
import { getDatabase } from '../_lib/wallet.js';

const SUPPLIER_URL = 'https://api.kingflexygh.com/api/v2';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const reference = String(req.query?.reference || '').trim();

  if (!/^ADGH-AFA-[a-f0-9-]{36}$/i.test(reference)) {
    return res.status(400).json({ error: 'Invalid AFA reference.' });
  }

  try {
    const sql = await getDatabase();

    const rows = await sql`
      SELECT reference, payment_status, status, supplier_status
      FROM public.afa_registration_orders
      WHERE reference = ${reference}
      LIMIT 1
    `;

    if (!rows.length) {
      return res.status(404).json({ error: 'AFA order not found.' });
    }

    const order = rows[0];

    if (order.payment_status !== 'paid') {
      return res.status(200).json({
        success: true,
        reference,
        status: order.status,
        message: 'Payment has not yet been confirmed.'
      });
    }

    if (String(process.env.PAYSTACK_MODE || 'test').toLowerCase() === 'test') {
      return res.status(200).json({
        success: true,
        reference,
        status: order.status,
        message: 'Test payment only. No real registration was submitted.'
      });
    }

    const apiKey = String(process.env.KINGFLEXY_API_KEY || '').trim();

    if (!apiKey) {
      return res.status(503).json({
        error: 'Supplier API is not configured.'
      });
    }

    const response = await fetch(
      `${SUPPLIER_URL}/afa/orders/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: apiKey,
          Accept: 'application/json'
        }
      }
    );

    const result = await response.json();

    if (!response.ok || result?.success !== true || !result?.data) {
      return res.status(200).json({
        success: true,
        reference,
        status: order.status,
        message: 'Your registration is awaiting supplier confirmation.'
      });
    }

    const data = result.data;
    const status = String(data.status || order.status).toLowerCase();

    await sql`
      UPDATE public.afa_registration_orders
      SET status = ${status},
          supplier_status = ${status},
          supplier_order_id = COALESCE(
            ${data.order_id ? String(data.order_id) : null},
            supplier_order_id
          ),
          supplier_response = ${JSON.stringify({
            order_id: data.order_id || null,
            reference: data.reference || reference,
            status
          })}::jsonb,
          updated_at = now()
      WHERE reference = ${reference}
        AND payment_status = 'paid'
    `;

    return res.status(200).json({
      success: true,
      reference,
      status,
      message: status === 'completed'
        ? 'Your AFA registration has been completed.'
        : status === 'cancelled'
          ? 'The supplier has cancelled this registration. Please contact support.'
          : 'Your AFA registration is still being processed.'
    });

  } catch (error) {
    console.error('AFA status error:', error.message);

    return res.status(500).json({
      error: 'Could not check AFA registration status.'
    });
  }
}
