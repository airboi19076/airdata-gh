
import { randomUUID } from 'node:crypto';
import { getDatabase } from '../_lib/wallet.js';

const RETAIL_PRICES = {
  MTN: {
    1: 495, 2: 990, 3: 1485, 4: 1980, 5: 2475,
    6: 2970, 8: 3960, 10: 4950, 15: 7425,
    20: 9900, 25: 12375, 30: 14850, 40: 19800,
    50: 24750
  },
  'AirtelTigo iShare': {
    1: 430, 2: 860, 3: 1290, 4: 1720, 5: 2150,
    6: 2580, 7: 3010, 8: 3440, 10: 4300,
    15: 6450, 20: 8600
  },
  'AirtelTigo BigTime': {
    20: 7400, 25: 7900, 30: 8400, 40: 9900,
    50: 10900, 100: 17900, 200: 32300, 250: 41600
  },
  Telecel: {
    10: 4200, 15: 6300, 20: 8400, 25: 10500,
    30: 12600, 40: 16800, 50: 21000
  }
};

const PROVIDERS = {
  MTN: 'mtn',
  'AirtelTigo iShare': 'atl',
  'AirtelTigo BigTime': 'atl',
  Telecel: 'vod'
};

function normalizePhone(value) {
  let phone = String(value || '').replace(/\D/g, '');

  if (phone.startsWith('233')) {
    phone = `0${phone.slice(3)}`;
  }

  return /^0\d{9}$/.test(phone) ? phone : null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      success: false,
      message: 'Method not allowed.'
    });
  }

  const suppliedKey = String(
    req.headers.authorization || ''
  ).replace(/^Bearer\s+/i, '').trim();

  const expectedKey = String(
    process.env.AIRDATA_USSD_API_KEY || ''
  ).trim();

  if (!expectedKey || suppliedKey !== expectedKey) {
    return res.status(401).json({
      success: false,
      message: 'USSD authorization failed.'
    });
  }

  const network = String(req.body?.network || '').trim();
  const volume = Number(req.body?.volume_gb);
  const recipient = normalizePhone(req.body?.recipient);
  const payer = normalizePhone(req.body?.payer_phone);

  if (!RETAIL_PRICES[network]) {
    return res.status(400).json({
      success: false,
      message: 'Invalid network selected.'
    });
  }

  if (
    !Number.isInteger(volume) ||
    !RETAIL_PRICES[network][volume]
  ) {
    return res.status(400).json({
      success: false,
      message: 'This data bundle is unavailable.'
    });
  }

  if (!recipient || !payer) {
    return res.status(400).json({
      success: false,
      message: 'Enter valid Ghana phone numbers.'
    });
  }

  const mode = String(
    process.env.PAYSTACK_MODE || 'live'
  ).trim().toLowerCase();

  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (
    !secretKey ||
    !['live', 'test'].includes(mode) ||
    (mode === 'live' && !secretKey.startsWith('sk_live_')) ||
    (mode === 'test' && !secretKey.startsWith('sk_test_'))
  ) {
    return res.status(500).json({
      success: false,
      message: 'Payment configuration is invalid.'
    });
  }

  const email = String(
    process.env.PAYSTACK_CUSTOMER_EMAIL ||
    'samasumadu33@gmail.com'
  ).trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(500).json({
      success: false,
      message: 'Payment email configuration is invalid.'
    });
  }

  const amount = RETAIL_PRICES[network][volume];
  const reference = `ADGH-${randomUUID()}`;

  try {
    const sql = await getDatabase();

    await sql`
      INSERT INTO public.guest_data_orders (
        reference,
        network,
        volume_gb,
        recipient,
        retail_price_pesewas,
        payment_status,
        payment_provider,
        status
      )
      VALUES (
        ${reference},
        ${network},
        ${volume},
        ${recipient},
        ${amount},
        'pending',
        'paystack',
        'awaiting_payment'
      )
    `;

    const response = await fetch(
      'https://api.paystack.co/charge',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          email,
          amount,
          currency: 'GHS',
          reference,
          mobile_money: {
            phone: payer,
            provider: PROVIDERS[network]
          },
          metadata: {
            purpose: 'AirData GH USSD data purchase',
            order_reference: reference,
            network,
            volume_gb: volume,
            recipient,
            channel: 'ussd'
          }
        })
      }
    );

    let result;

    try {
      result = await response.json();
    } catch {
      result = null;
    }

    if (!response.ok || result?.status !== true) {
      await sql`
        UPDATE public.guest_data_orders
        SET payment_status = 'failed',
            status = 'payment_failed',
            payment_response = ${JSON.stringify(result || {})}::jsonb,
            updated_at = now()
        WHERE reference = ${reference}
          AND payment_status = 'pending'
      `;

      return res.status(502).json({
        success: false,
        message:
          result?.message ||
          'Could not initiate the MoMo payment.'
      });
    }

    await sql`
      UPDATE public.guest_data_orders
      SET payment_provider_reference = ${reference},
          payment_response = ${JSON.stringify(result)}::jsonb,
          updated_at = now()
      WHERE reference = ${reference}
    `;

    return res.status(200).json({
      success: true,
      reference,
      amount: (amount / 100).toFixed(2),
      message:
        result?.data?.display_text ||
        'Please approve the payment prompt on your phone.'
    });

  } catch (error) {
    console.error(
      'AirData USSD payment error:',
      error?.message || error
    );

    return res.status(500).json({
      success: false,
      message: 'Could not start your order. Please try again.'
    });
  }
}
