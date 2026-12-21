
import { randomUUID } from 'node:crypto';
import { getDatabase, requireUser } from '../_lib/wallet.js';

const SITE_URL = 'https://airdata-gh.vercel.app';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: 'Method not allowed.'
    });
  }

  let customerUser = null;

  if (req.headers.authorization) {
    customerUser = await requireUser(req, res);
    if (!customerUser) return;
  }

  const network = String(req.body?.network || '').trim();
  const phone = String(req.body?.beneficiary_phone || '').trim();
  const amount = Number(req.body?.amount);

  const allowedNetworks = ['MTN', 'Telecel', 'AirtelTigo'];

  if (!allowedNetworks.includes(network)) {
    return res.status(400).json({
      error: 'Please select a valid airtime network.'
    });
  }

  if (!/^0\d{9}$/.test(phone)) {
    return res.status(400).json({
      error: 'Enter a valid 10-digit Ghana phone number.'
    });
  }

  if (
    !Number.isInteger(amount) ||
    amount < 1 ||
    amount > 500
  ) {
    return res.status(400).json({
      error: 'Airtime amount must be between GH₵1 and GH₵500.'
    });
  }

  const email = String(
    customerUser?.email ||
    req.body?.email ||
    ''
  ).trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({
      error: 'A valid email address is required.'
    });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const mode = String(process.env.PAYSTACK_MODE || 'live')
    .trim()
    .toLowerCase();

  if (!secretKey) {
    return res.status(500).json({
      error: 'Paystack secret key is missing.'
    });
  }

  if (
    (mode === 'test' && !secretKey.startsWith('sk_test_')) ||
    (mode === 'live' && !secretKey.startsWith('sk_live_')) ||
    !['test', 'live'].includes(mode)
  ) {
    return res.status(500).json({
      error: 'Paystack payment configuration is invalid.'
    });
  }

  const amountPesewas = amount * 100;
  const reference = `ADGH-${randomUUID()}`;

  try {
    const sql = await getDatabase();

    await sql`
      INSERT INTO public.airtime_orders (
        reference,
        network,
        beneficiary_phone,
        airtime_amount,
        retail_price_pesewas,
        payment_status,
        payment_provider,
        customer_email,
        customer_user_id,
        status
      )
      VALUES (
        ${reference},
        ${network},
        ${phone},
        ${amount},
        ${amountPesewas},
        'pending',
        'paystack',
        ${email},
        ${customerUser?.id || null},
        'awaiting_payment'
      )
    `;

    const paymentResponse = await fetch(
      'https://api.paystack.co/transaction/initialize',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          email,
          amount: amountPesewas,
          currency: 'GHS',
          reference,
          callback_url:
            `${SITE_URL}/?page=buy-airtime&reference=${encodeURIComponent(reference)}`,
          metadata: {
            purpose: 'AirData GH airtime purchase',
            order_type: 'airtime',
            order_reference: reference,
            network,
            beneficiary_phone: phone,
            airtime_amount: amount
          }
        })
      }
    );

    let result;

    try {
      result = await paymentResponse.json();
    } catch {
      result = null;
    }

    if (
      !paymentResponse.ok ||
      result?.status !== true ||
      !result?.data?.authorization_url
    ) {
      await sql`
        UPDATE public.airtime_orders
        SET payment_status = 'failed',
            status = 'payment_failed',
            payment_response = ${JSON.stringify(result || {})}::jsonb,
            updated_at = now()
        WHERE reference = ${reference}
          AND payment_status = 'pending'
      `;

      return res.status(502).json({
        error: result?.message ||
          'Could not start airtime payment. Please try again.'
      });
    }

    await sql`
      UPDATE public.airtime_orders
      SET payment_provider_reference = ${reference},
          payment_response = ${JSON.stringify(result)}::jsonb,
          updated_at = now()
      WHERE reference = ${reference}
    `;

    return res.status(200).json({
      success: true,
      payment_url: result.data.authorization_url,
      reference,
      amount: amount.toFixed(2),
      currency: 'GHS'
    });

  } catch (error) {
    console.error(
      'Airtime checkout initialization failed:',
      error.message
    );

    return res.status(500).json({
      error: 'Could not initialize airtime order. Please try again.'
    });
  }
}
