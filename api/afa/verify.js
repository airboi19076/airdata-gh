
import { getDatabase } from '../_lib/wallet.js';
import { decryptAfaData } from '../_lib/afa-security.js';

const SUPPLIER_URL = 'https://api.kingflexygh.com/api/v2';

async function verifyPaystack(reference, secretKey) {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${secretKey}`,
        Accept: 'application/json'
      }
    }
  );

  const result = await response.json();

  if (
    !response.ok ||
    result?.status !== true ||
    result?.data?.status !== 'success' ||
    result?.data?.reference !== reference ||
    result?.data?.currency !== 'GHS' ||
    Number(result?.data?.amount) !== 1900
  ) {
    throw new Error('Payment could not be verified.');
  }

  return result.data;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const reference = String(req.body?.reference || '').trim();

  if (!/^ADGH-AFA-[a-f0-9-]{36}$/i.test(reference)) {
    return res.status(400).json({ error: 'Invalid AFA reference.' });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const mode = String(process.env.PAYSTACK_MODE || 'test').toLowerCase();

  if (!secretKey) {
    return res.status(500).json({ error: 'Paystack is not configured.' });
  }

  try {
    const sql = await getDatabase();

    const rows = await sql`
      SELECT reference, amount_pesewas, payment_status,
             status, applicant_data_encrypted
      FROM public.afa_registration_orders
      WHERE reference = ${reference}
      LIMIT 1
    `;

    if (!rows.length) {
      return res.status(404).json({ error: 'AFA order not found.' });
    }

    let order = rows[0];

    if (order.payment_status === 'paid') {
      if (mode === 'test') {
        return res.status(200).json({
          success: true,
          reference,
          status: order.status,
          message: 'Test payment received. No real registration was submitted.'
        });
      }

      if (order.status !== 'awaiting_payment') {
        return res.status(200).json({
          success: true,
          reference,
          status: order.status,
          message: 'Your payment has already been processed.'
        });
      }
    } else {
      const transaction = await verifyPaystack(reference, secretKey);

      const payment = await sql`
        UPDATE public.afa_registration_orders
        SET payment_status = 'paid',
            payment_response = ${JSON.stringify({
              id: transaction.id,
              status: transaction.status,
              reference: transaction.reference,
              amount: transaction.amount,
              currency: transaction.currency,
              paid_at: transaction.paid_at,
              channel: transaction.channel
            })}::jsonb,
            updated_at = now()
        WHERE reference = ${reference}
          AND payment_status = 'pending'
          AND amount_pesewas = 1900
        RETURNING reference, status, applicant_data_encrypted
      `;

      if (!payment.length) {
        const latest = await sql`
          SELECT status, payment_status
          FROM public.afa_registration_orders
          WHERE reference = ${reference}
          LIMIT 1
        `;

        return res.status(200).json({
          success: true,
          reference,
          status: latest[0]?.status || 'processing',
          message: 'Your payment is already being processed.'
        });
      }

      order = payment[0];
    }

    if (mode === 'test') {
      await sql`
        UPDATE public.afa_registration_orders
        SET status = 'test_payment_received',
            updated_at = now()
        WHERE reference = ${reference}
      `;

      return res.status(200).json({
        success: true,
        reference,
        status: 'test_payment_received',
        message: 'Test payment received. No real AFA registration was submitted.'
      });
    }

    const apiKey = String(process.env.KINGFLEXY_API_KEY || '').trim();

    if (!apiKey) {
      return res.status(500).json({
        error: 'KiNG FLEXY API key is missing. Payment is recorded; contact support.'
      });
    }

    // Claim the order once. This prevents duplicate supplier submissions.
    const claimed = await sql`
      UPDATE public.afa_registration_orders
      SET status = 'supplier_submitting',
          updated_at = now()
      WHERE reference = ${reference}
        AND payment_status = 'paid'
        AND status = 'awaiting_payment'
      RETURNING applicant_data_encrypted
    `;

    if (!claimed.length) {
      return res.status(200).json({
        success: true,
        reference,
        status: 'processing',
        message: 'Your registration is already being processed.'
      });
    }

    const applicant = decryptAfaData(
      claimed[0].applicant_data_encrypted
    );

    let supplierResponse;

    try {
      supplierResponse = await fetch(`${SUPPLIER_URL}/afa/register`, {
        method: 'POST',
        headers: {
          Authorization: apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          reference,
          ...applicant
        })
      });
    } catch {
      await sql`
        UPDATE public.afa_registration_orders
        SET status = 'supplier_submission_unknown',
            updated_at = now()
        WHERE reference = ${reference}
      `;

      return res.status(200).json({
        success: true,
        reference,
        status: 'supplier_submission_unknown',
        message: 'Payment confirmed. We are checking the supplier submission.'
      });
    }

    let result = null;

    try {
      result = await supplierResponse.json();
    } catch {
      result = null;
    }

    if (!supplierResponse.ok || result?.success !== true || !result?.data) {
      await sql`
        UPDATE public.afa_registration_orders
        SET status = 'supplier_submission_unknown',
            supplier_response = ${JSON.stringify({
              http_status: supplierResponse.status,
              message: result?.message || 'Supplier response requires review.'
            })}::jsonb,
            updated_at = now()
        WHERE reference = ${reference}
      `;

      return res.status(200).json({
        success: true,
        reference,
        status: 'supplier_submission_unknown',
        message: 'Payment confirmed. Your registration is awaiting supplier confirmation.'
      });
    }

    const supplierStatus = String(result.data.status || 'pending').toLowerCase();

    await sql`
      UPDATE public.afa_registration_orders
      SET status = ${supplierStatus},
          supplier_status = ${supplierStatus},
          supplier_order_id = ${result.data.order_id ? String(result.data.order_id) : null},
          supplier_response = ${JSON.stringify({
            order_id: result.data.order_id || null,
            reference: result.data.reference || reference,
            status: supplierStatus
          })}::jsonb,
          updated_at = now()
      WHERE reference = ${reference}
    `;

    return res.status(200).json({
      success: true,
      reference,
      status: supplierStatus,
      message: supplierStatus === 'completed'
        ? 'Your AFA registration has been completed.'
        : 'Payment confirmed. Your AFA registration is being processed.'
    });

  } catch (error) {
    console.error('AFA verification error:', error.message);

    return res.status(500).json({
      error: error.message || 'Could not verify AFA payment.'
    });
  }
}
