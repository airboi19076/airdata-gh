
import {
  createHmac,
  timingSafeEqual
} from 'node:crypto';
import { creditAgentCommission } from '../_lib/agent-commission.js';
import { getDatabase } from '../_lib/wallet.js';

export const config = {
  api: {
    bodyParser: false
  }
};

const NETWORK_MAP = {
  MTN: 'MTN',
  'AirtelTigo iShare': 'AT-iShare',
  'AirtelTigo BigTime': 'AT-BigTime',
  Telecel: 'Telecel'
};

const SITE_MODE = String(process.env.PAYSTACK_MODE || 'live')
  .trim()
  .toLowerCase();

async function readRawBody(req) {
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody;

  const chunks = [];
  let total = 0;

  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;

    if (total > 1024 * 1024) {
      throw new Error('Webhook request is too large.');
    }

    chunks.push(buffer);
  }

  return Buffer.concat(chunks);
}

function safeCompare(expected, receivedHex) {
  if (
    typeof receivedHex !== 'string' ||
    !/^[0-9a-f]{128}$/i.test(receivedHex)
  ) return false;

  const received = Buffer.from(receivedHex, 'hex');

  return expected.length === received.length &&
    timingSafeEqual(expected, received);
}

function verifyLegacySignature(rawBody, signature, secretKey) {
  if (
    typeof signature !== 'string' ||
    !/^[0-9a-f]{128}$/i.test(signature)
  ) return false;

  const expected = createHmac('sha512', secretKey)
    .update(rawBody)
    .digest();

  return safeCompare(expected, signature);
}

function verifyNewSignature(rawBody, header, webhookSecret) {
  if (typeof header !== 'string' || !webhookSecret) return false;

  let timestamp = null;
  const signatures = [];

  for (const part of header.split(',')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;

    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (key === 't') {
      if (timestamp !== null || !/^\d+$/.test(value)) return false;
      timestamp = Number(value);
    }

    if (key === 'v1') {
      const colon = value.indexOf(':');
      if (colon !== -1) signatures.push(value.slice(colon + 1));
    }
  }

  if (
    timestamp === null ||
    signatures.length === 0 ||
    Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300
  ) return false;

  const expected = createHmac('sha512', webhookSecret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest();

  return signatures.some(signature => safeCompare(expected, signature));
}

function verifyPaystackSignature(req, rawBody, secretKey) {
  const newSignature = req.headers['paystack-signature'];
  const webhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET;

  if (newSignature && webhookSecret) {
    return verifyNewSignature(
      rawBody,
      newSignature,
      webhookSecret
    );
  }

  return verifyLegacySignature(
    rawBody,
    req.headers['x-paystack-signature'],
    secretKey
  );
}

async function verifyTransaction(reference, secretKey) {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: 'GET',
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
    result?.data?.currency !== 'GHS'
  ) {
    throw new Error('Paystack transaction verification failed.');
  }

  return result.data;
}

/*
 * Reconcile an order already marked paid.
 * Never blindly submit another bundle when the previous supplier request
 * might already have reached KingFlexy.
 */
async function syncExistingSupplierOrder(sql, reference, supplierKey) {
  if (!supplierKey) return 'awaiting_confirmation';

  let lookupResponse;

  try {
    lookupResponse = await fetch(
      `https://api.kingflexygh.com/api/v2/orders/${encodeURIComponent(reference)}`,
      {
        method: 'GET',
        headers: {
          Authorization: supplierKey,
          Accept: 'application/json'
        }
      }
    );
  } catch (error) {
    console.error('Supplier lookup failed:', error.message);
    return 'awaiting_confirmation';
  }

  let result = null;

  try {
    result = await lookupResponse.json();
  } catch {}

  // Retry only when KiNG FLEXY explicitly confirms the order was not found.
  if (lookupResponse.status === 404) {
    const orders = await sql`
      SELECT network, volume_gb, recipient
      FROM public.guest_data_orders
      WHERE reference = ${reference}
        AND payment_status = 'paid'
      LIMIT 1
    `;

    if (!orders.length) return 'awaiting_confirmation';

    const order = orders[0];
    const supplierNetwork = NETWORK_MAP[order.network];

    if (!supplierNetwork) return 'awaiting_confirmation';

    let retryResponse;

    try {
      retryResponse = await fetch(
        'https://api.kingflexygh.com/api/v2/data/purchase',
        {
          method: 'POST',
          headers: {
            Authorization: supplierKey,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            network: supplierNetwork,
            volume_gb: Number(order.volume_gb),
            recipient: order.recipient,
            reference
          })
        }
      );
    } catch (error) {
      console.error('Supplier recovery request failed:', error.message);
      return 'awaiting_confirmation';
    }

    try {
      result = await retryResponse.json();
    } catch {
      result = null;
    }

    if (!retryResponse.ok || result?.success !== true || !result?.data) {
      return 'awaiting_confirmation';
    }
  } else if (
    !lookupResponse.ok ||
    result?.success !== true ||
    !result?.data
  ) {
    return 'awaiting_confirmation';
  }

  const data = result.data;
  const allowed = [
    'pending',
    'queued',
    'blacklisted',
    'processing',
    'completed',
    'failed',
    'refunded'
  ];

  const status = String(data.status || '').toLowerCase();

  if (!allowed.includes(status)) return 'awaiting_confirmation';

  await sql`
    UPDATE public.guest_data_orders
    SET status = ${status},
        supplier_status = ${status},
        supplier_order_id = COALESCE(
          ${data.order_id ? String(data.order_id) : null},
          supplier_order_id
        ),
        supplier_response = ${JSON.stringify(data)}::jsonb,
        updated_at = now()
    WHERE reference = ${reference}
      AND payment_status = 'paid'
  `;

  if (status === 'completed') {
    await creditAgentCommission(sql, reference);
  }

  return status;
}
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');

    return res.status(405).json({
      received: false,
      error: 'Method not allowed.'
    });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    return res.status(500).json({
      received: false,
      error: 'Payment configuration is incomplete.'
    });
  }

  if (
    (SITE_MODE === 'test' && !secretKey.startsWith('sk_test_')) ||
    (SITE_MODE === 'live' && !secretKey.startsWith('sk_live_')) ||
    !['test', 'live'].includes(SITE_MODE)
  ) {
    return res.status(500).json({
      received: false,
      error: 'Paystack payment mode configuration is invalid.'
    });
  }

  let rawBody;
  let event;

  try {
    rawBody = await readRawBody(req);

    if (!verifyPaystackSignature(req, rawBody, secretKey)) {
      return res.status(401).json({
        received: false,
        error: 'Invalid payment notification signature.'
      });
    }

    event = JSON.parse(rawBody.toString('utf8'));
  } catch (error) {
    console.error('Webhook request error:', error.message);

    return res.status(400).json({
      received: false,
      error: 'Invalid webhook request.'
    });
  }

  if (event?.event !== 'charge.success') {
    return res.status(200).json({
      received: true,
      ignored: true
    });
  }

  const reference = String(event?.data?.reference || '').trim();

  if (!/^ADGH-[a-f0-9-]{20,50}$/i.test(reference)) {
    return res.status(400).json({
      received: false,
      error: 'Invalid order reference.'
    });
  }

  try {
    const sql = await getDatabase();

    const transaction = await verifyTransaction(reference, secretKey);
    const amountPesewas = Number(transaction.amount);

    if (!Number.isInteger(amountPesewas) || amountPesewas <= 0) {
      return res.status(400).json({
        received: false,
        error: 'Invalid payment amount.'
      });
    }

    // AIRTIME PURCHASE: handle this separately from data bundle orders.
    const airtimeOrders = await sql`
      SELECT *
      FROM public.airtime_orders
      WHERE reference = ${reference}
        AND payment_provider = 'paystack'
      LIMIT 1
    `;

    if (airtimeOrders.length) {
      const airtime = airtimeOrders[0];

      if (Number(airtime.retail_price_pesewas) !== amountPesewas) {
        return res.status(400).json({
          received: false,
          error: 'Airtime payment amount does not match.'
        });
      }

      if (airtime.payment_status === 'paid') {
        return res.status(200).json({
          received: true,
          already_processed: true,
          delivery: airtime.status
        });
      }

      const claimedAirtime = await sql`
        UPDATE public.airtime_orders
        SET payment_status = 'paid',
            payment_provider_reference = ${reference},
            payment_response = ${JSON.stringify(transaction)}::jsonb,
            status = 'submitting',
            updated_at = now()
        WHERE reference = ${reference}
          AND payment_status = 'pending'
          AND status = 'awaiting_payment'
          AND retail_price_pesewas = ${amountPesewas}
        RETURNING *
      `;

      if (!claimedAirtime.length) {
        return res.status(200).json({
          received: true,
          already_processed: true
        });
      }

      if (SITE_MODE === 'test') {
        await sql`
          UPDATE public.airtime_orders
          SET status = 'test_payment_received',
              supplier_status = 'test_mode_no_delivery',
              updated_at = now()
          WHERE reference = ${reference}
        `;

        return res.status(200).json({
          received: true,
          test_payment: true
        });
      }

      const commissionKey = String(
        process.env.KINGFLEXY_COMMISSION_API_KEY || ''
      ).trim();

      if (!commissionKey.startsWith('kf_cs_live_')) {
        await sql`
          UPDATE public.airtime_orders
          SET status = 'awaiting_supplier_configuration',
              supplier_status = 'awaiting_confirmation',
              updated_at = now()
          WHERE reference = ${reference}
        `;

        return res.status(200).json({
          received: true,
          delivery: 'awaiting_supplier_configuration'
        });
      }

      let supplierResponse;

      try {
        supplierResponse = await fetch(
          'https://api.kingflexygh.com/api/v2/airtime/purchase',
          {
            method: 'POST',
            headers: {
              Authorization: commissionKey,
              'Content-Type': 'application/json',
              Accept: 'application/json'
            },
            body: JSON.stringify({
              network: airtime.network,
              beneficiary_phone: airtime.beneficiary_phone,
              amount: Number(airtime.airtime_amount),
              reference
            })
          }
        );
      } catch (error) {
        console.error('King Flexy airtime request error:', error);
        await sql`
          UPDATE public.airtime_orders
          SET status = 'processing',
              supplier_status = 'awaiting_confirmation',
              updated_at = now()
          WHERE reference = ${reference}
        `;

        return res.status(200).json({
          received: true,
          delivery: 'awaiting_confirmation'
        });
      }

      let supplierResult = {};
      try {
        supplierResult = await supplierResponse.json();
      } catch {}

      if (!supplierResponse.ok || supplierResult?.success !== true) {
        await sql`
          UPDATE public.airtime_orders
          SET status = 'processing',
              supplier_status = 'awaiting_confirmation',
              supplier_response = ${JSON.stringify(supplierResult)}::jsonb,
              updated_at = now()
          WHERE reference = ${reference}
        `;

        return res.status(200).json({
          received: true,
          delivery: 'supplier_confirmation_pending'
        });
      }

      const supplierStatus = String(
        supplierResult.data?.status || 'processing'
      ).toLowerCase();

      const allowedAirtimeStatuses = [
        'pending', 'queued', 'processing',
        'completed', 'failed', 'refunded'
      ];

      const safeAirtimeStatus = allowedAirtimeStatuses.includes(supplierStatus)
        ? supplierStatus
        : 'processing';

      await sql`
        UPDATE public.airtime_orders
        SET status = ${safeAirtimeStatus},
            supplier_status = ${safeAirtimeStatus},
            supplier_order_id = ${
              supplierResult.data?.order_id
                ? String(supplierResult.data.order_id)
                : null
            },
            supplier_response = ${JSON.stringify(supplierResult)}::jsonb,
            updated_at = now()
        WHERE reference = ${reference}
          AND payment_status = 'paid'
      `;

      return res.status(200).json({
        received: true,
        delivery: safeAirtimeStatus
      });
    }

    

    const orders = await sql`
      SELECT
        reference,
        network,
        volume_gb,
        recipient,
        retail_price_pesewas,
        payment_status,
        payment_provider
      FROM public.guest_data_orders
      WHERE reference = ${reference}
        AND payment_provider = 'paystack'
      LIMIT 1
    `;

    if (!orders.length) {
      return res.status(404).json({
        received: false,
        error: 'Order not found.'
      });
    }

    const order = orders[0];

    if (Number(order.retail_price_pesewas) !== amountPesewas) {
      return res.status(400).json({
        received: false,
        error: 'Payment amount does not match the order.'
      });
    }

    // A repeated webhook checks the existing supplier order, not a new purchase.
    if (order.payment_status === 'paid') {
      const supplierKey = (process.env.KINGFLEXY_API_KEY || '')
        .replace(/\s+/g, '');

      const delivery = SITE_MODE === 'live'
        ? await syncExistingSupplierOrder(sql, reference, supplierKey)
        : 'test_payment_received';

      return res.status(200).json({
        received: true,
        already_processed: true,
        delivery
      });
    }

    // Atomically claim the order after Paystack verification.
    const claimed = await sql`
      UPDATE public.guest_data_orders
      SET payment_status = 'paid',
          payment_provider_reference = ${reference},
          payment_response = ${JSON.stringify(transaction)}::jsonb,
          status = 'submitting',
          supplier_status = 'submitting',
          updated_at = now()
      WHERE reference = ${reference}
        AND payment_provider = 'paystack'
        AND payment_status = 'pending'
        AND status = 'awaiting_payment'
        AND retail_price_pesewas = ${amountPesewas}
      RETURNING reference, network, volume_gb, recipient
    `;

    if (!claimed.length) {
      return res.status(200).json({
        received: true,
        already_processed: true
      });
    }

    const paidOrder = claimed[0];

    if (SITE_MODE === 'test') {
      await sql`
        UPDATE public.guest_data_orders
        SET status = 'test_payment_received',
            supplier_status = 'test_mode_no_delivery',
            updated_at = now()
        WHERE reference = ${reference}
      `;

      return res.status(200).json({
        received: true,
        test_payment: true,
        delivery: 'disabled_in_test_mode'
      });
    }

    const supplierKey = (process.env.KINGFLEXY_API_KEY || '')
      .replace(/\s+/g, '');

    if (!supplierKey) {
      await sql`
        UPDATE public.guest_data_orders
        SET status = 'processing',
            supplier_status = 'awaiting_confirmation',
            updated_at = now()
        WHERE reference = ${reference}
      `;

      return res.status(200).json({
        received: true,
        delivery: 'awaiting_supplier_configuration'
      });
    }

    const supplierNetwork = NETWORK_MAP[paidOrder.network];

    if (!supplierNetwork) {
      await sql`
        UPDATE public.guest_data_orders
        SET status = 'processing',
            supplier_status = 'awaiting_confirmation',
            updated_at = now()
        WHERE reference = ${reference}
      `;

      return res.status(200).json({
        received: true,
        delivery: 'network_requires_confirmation'
      });
    }

    const supplierResponse = await fetch(
      'https://api.kingflexygh.com/api/v2/data/purchase',
      {
        method: 'POST',
        headers: {
          Authorization: supplierKey,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          network: supplierNetwork,
          volume_gb: Number(paidOrder.volume_gb),
          recipient: paidOrder.recipient,
          reference: paidOrder.reference
        })
      }
    );

    let supplierResult;

    try {
      supplierResult = await supplierResponse.json();
    } catch {
      supplierResult = {};
    }

    // HTTP 200 alone is insufficient: require explicit supplier success.
    if (
      !supplierResponse.ok ||
      supplierResult?.success !== true ||
      !supplierResult?.data
    ) {
      await sql`
        UPDATE public.guest_data_orders
        SET status = 'processing',
            supplier_status = 'awaiting_confirmation',
            supplier_response = ${JSON.stringify(supplierResult || {})}::jsonb,
            updated_at = now()
        WHERE reference = ${reference}
          AND payment_status = 'paid'
      `;

      return res.status(200).json({
        received: true,
        delivery: 'supplier_confirmation_pending'
      });
    }

    const allowedStatuses = [
      'pending',
      'queued',
      'blacklisted',
      'processing',
      'completed',
      'failed',
      'refunded'
    ];

    const returnedStatus = String(
      supplierResult.data.status || 'processing'
    ).toLowerCase();

    const supplierStatus = allowedStatuses.includes(returnedStatus)
      ? returnedStatus
      : 'processing';

    const supplierOrderId =
      supplierResult.data.order_id ||
      supplierResult.data.id ||
      null;

    await sql`
      UPDATE public.guest_data_orders
      SET status = ${supplierStatus},
          supplier_status = ${supplierStatus},
          supplier_order_id = ${supplierOrderId},
          supplier_response = ${JSON.stringify(supplierResult)}::jsonb,
          updated_at = now()
      WHERE reference = ${reference}
    `;

    if (supplierStatus === 'completed') {
      await creditAgentCommission(sql, reference);
    }

    return res.status(200).json({
      received: true,
      delivery: supplierStatus
    });

  } catch (error) {
    console.error(
      'Paystack callback processing error:',
      error.message
    );

    return res.status(500).json({
      received: false,
      error: 'Payment notification could not be processed.'
    });
  }
}
