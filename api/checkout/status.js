
import { getDatabase } from '../_lib/wallet.js';
import { creditAgentCommission } from '../_lib/agent-commission.js';
const ALLOWED_STATUSES = [
  'pending',
  'queued',
  'blacklisted',
  'processing',
  'completed',
  'failed',
  'refunded'
];

function getMessage(status) {
  const messages = {
    awaiting_payment: 'Waiting for your payment confirmation.',
    payment_failed: 'Your payment was not successful. No data order was submitted.',
    submitting: 'Payment confirmed. Submitting your data order.',
    test_payment_received: 'Test payment received. No real data bundle was purchased.',
    pending: 'Your order has been received and is awaiting processing.',
    queued: 'Your order is queued and waiting for processing.',
    blacklisted: 'Your order is on hold with the supplier. Please contact support.',
    processing: 'Your data bundle is being processed.',
    completed: 'Your data bundle has been delivered successfully.',
    failed: 'The supplier could not complete your order. Please contact support.',
    refunded: 'The supplier marked this order as refunded. Please contact support if the payment has not been returned.'
  };

  return messages[status] || 'Your order is being checked.';
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');

    return res.status(405).json({
      error: 'Method not allowed.'
    });
  }

  const reference = String(req.query?.reference || '').trim();

  if (!/^ADGH-[a-f0-9-]{20,50}$/i.test(reference)) {
    return res.status(400).json({
      error: 'Invalid order reference.'
    });
  }

  try {
    const sql = await getDatabase();

    const orders = await sql`
            SELECT
        reference,
        network,
        volume_gb,
        recipient,
        retail_price_pesewas,
        payment_status,
        payment_provider,
        status,
        supplier_status,
        supplier_order_id,
        supplier_response,
        replacement_reference,
        replacement_status,
        replacement_order_id,
        replacement_requested_at,
        replacement_response
      FROM public.guest_data_orders
      WHERE reference = ${reference}
      LIMIT 1
    `;

    if (!orders.length) {
      return res.status(404).json({
        error: 'Order not found.'
      });
    }

    const order = orders[0];

       const mode = String(process.env.PAYSTACK_MODE || 'live')
      .trim()
      .toLowerCase();

    if (!['live', 'test'].includes(mode)) {
      return res.status(500).json({
        error: 'Invalid Paystack payment mode.'
      });
    }

    if (order.payment_status !== 'paid') {
      if (
        order.payment_status !== 'pending' ||
        order.payment_provider !== 'paystack' ||
        order.status !== 'awaiting_payment'
      ) {
        const currentStatus = String(
          order.status || 'awaiting_payment'
        ).toLowerCase();

        return res.status(200).json({
          success: true,
          reference,
          payment_status: order.payment_status,
          status: currentStatus,
          message: getMessage(currentStatus)
        });
      }

      const secretKey = process.env.PAYSTACK_SECRET_KEY;

      if (
        !secretKey ||
        (mode === 'live' && !secretKey.startsWith('sk_live_')) ||
        (mode === 'test' && !secretKey.startsWith('sk_test_'))
      ) {
        return res.status(500).json({
          error: 'Paystack configuration is invalid.'
        });
      }

      let verification;

      try {
        const verifyResponse = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${secretKey}`,
              Accept: 'application/json'
            }
          }
        );

        verification = await verifyResponse.json();

        if (!verifyResponse.ok) {
          throw new Error('Paystack verification request failed.');
        }
      } catch (error) {
        console.error('Paystack status verification failed:', error.message);

        return res.status(200).json({
          success: true,
          reference,
          payment_status: 'pending',
          status: 'awaiting_payment',
          message: 'Waiting for Paystack payment confirmation.'
        });
      }

      const transaction = verification?.data;
      const amountPesewas = Number(transaction?.amount);

      if (
        verification?.status !== true ||
        transaction?.status !== 'success' ||
        transaction?.reference !== reference ||
        transaction?.currency !== 'GHS'
      ) {
        return res.status(200).json({
          success: true,
          reference,
          payment_status: 'pending',
          status: 'awaiting_payment',
          message: 'Waiting for Paystack payment confirmation.'
        });
      }

      if (
        !Number.isInteger(amountPesewas) ||
        amountPesewas !== Number(order.retail_price_pesewas)
      ) {
        return res.status(409).json({
          success: false,
          reference,
          payment_status: 'pending',
          status: 'awaiting_payment',
          message: 'Payment amount does not match this order.'
        });
      }

      const claimed = await sql`
        UPDATE public.guest_data_orders
        SET payment_status = 'paid',
            payment_provider_reference = ${reference},
            payment_response = ${JSON.stringify(transaction)}::jsonb,
            status = 'submitting',
            supplier_status = 'submitting',
            updated_at = now()
        WHERE reference = ${reference}
          AND payment_status = 'pending'
          AND status = 'awaiting_payment'
          AND retail_price_pesewas = ${amountPesewas}
        RETURNING reference
      `;

      if (!claimed.length) {
        const latest = await sql`
          SELECT payment_status, status
          FROM public.guest_data_orders
          WHERE reference = ${reference}
          LIMIT 1
        `;

        if (latest[0]?.payment_status !== 'paid') {
          return res.status(200).json({
            success: true,
            reference,
            payment_status: latest[0]?.payment_status || 'pending',
            status: latest[0]?.status || 'awaiting_payment',
            message: 'Your payment is still being reconciled.'
          });
        }
      }
    }

    // Test-mode Paystack payments must never cause real bundle delivery.
    if (
      order.payment_provider === 'paystack' &&
      mode === 'test'
    ) {
      return res.status(200).json({
        success: true,
        reference,
        payment_status: 'paid',
        status: 'test_payment_received',
        supplier_status: 'test_mode_no_delivery',
        message: getMessage('test_payment_received')
      });
    }

    const apiKey = (process.env.KINGFLEXY_API_KEY || '')
      .replace(/\s+/g, '');

    if (!apiKey) {
      return res.status(200).json({
        success: true,
        reference,
        payment_status: 'paid',
        status: 'processing',
        message: 'Payment confirmed. Your order is awaiting supplier confirmation.'
      });
    }

    const savedStatus = String(
      order.supplier_status || order.status || ''
    ).toLowerCase();

    if (['completed', 'failed', 'refunded'].includes(savedStatus)) {
      return res.status(200).json({
        success: true,
        reference,
        payment_status: 'paid',
        status: savedStatus,
        supplier_status: savedStatus,
        replacement_reference: order.replacement_reference || null,
replacement_status: order.replacement_status || null,
        message: getMessage(savedStatus)
      });
    }
    let supplierResponse;

    try {
      supplierResponse = await fetch(
        `https://api.kingflexygh.com/api/v2/orders/${encodeURIComponent(reference)}`,
        {
          method: 'GET',
          headers: {
            Authorization: apiKey,
            Accept: 'application/json'
          }
        }
      );
    } catch (error) {
      console.error('Supplier status request failed:', error.message);

      return res.status(200).json({
        success: true,
        reference,
        payment_status: 'paid',
        status: 'processing',
        message: 'Payment confirmed. We are waiting for the supplier status update.'
      });
    }

    let supplierResult = null;

    try {
      supplierResult = await supplierResponse.json();
    } catch {}

    // Recover only after an explicit supplier 404.
    if (supplierResponse.status === 404) {
      const networkMap = {
        MTN: 'MTN',
        'AirtelTigo iShare': 'AT-iShare',
        'AirtelTigo BigTime': 'AT-BigTime',
        Telecel: 'Telecel'
      };

      const supplierNetwork = networkMap[order.network];

      if (!supplierNetwork) {
        return res.status(200).json({
          success: true,
          reference,
          payment_status: 'paid',
          status: 'processing',
          message: 'Payment confirmed. Your supplier order is being checked.'
        });
      }

      try {
        supplierResponse = await fetch(
          'https://api.kingflexygh.com/api/v2/data/purchase',
          {
            method: 'POST',
            headers: {
              Authorization: apiKey,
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

        supplierResult = await supplierResponse.json();
      } catch (error) {
        console.error('Supplier recovery request failed:', error.message);

        return res.status(200).json({
          success: true,
          reference,
          payment_status: 'paid',
          status: 'processing',
          message: 'Payment confirmed. Your order is awaiting supplier confirmation.'
        });
      }
    }

    if (
      !supplierResponse.ok ||
      supplierResult?.success !== true ||
      !supplierResult?.data
    ) {
      return res.status(200).json({
        success: true,
        reference,
        payment_status: 'paid',
        status: 'processing',
        message: 'Payment confirmed. Your data order is awaiting supplier confirmation.'
      });
    }
 
    const data = supplierResult.data;
    const supplierStatus = String(
      data.status || ''
    ).toLowerCase();

    if (!ALLOWED_STATUSES.includes(supplierStatus)) {
      return res.status(200).json({
        success: true,
        reference,
        payment_status: 'paid',
        status: 'processing',
        message: 'Payment confirmed. The supplier status is being checked.'
      });
    }

    await sql`
      UPDATE public.guest_data_orders
      SET status = ${supplierStatus},
          supplier_status = ${supplierStatus},
          supplier_order_id = COALESCE(
            ${data.order_id ? String(data.order_id) : null},
            supplier_order_id
          ),
          supplier_response = ${JSON.stringify(data)}::jsonb,
          updated_at = now()
      WHERE reference = ${reference}
        AND payment_status = 'paid'
    `;
    if (supplierStatus === 'completed') {
  await creditAgentCommission(sql, reference);
}

    return res.status(200).json({
      success: true,
      reference,
      payment_status: 'paid',
      status: supplierStatus,
      replacement_reference: order.replacement_reference || null,
replacement_status: order.replacement_status || null,
      supplier_status: supplierStatus,
      message: getMessage(supplierStatus)
    });

  } catch (error) {
    console.error(
      'Checkout status check failed:',
      error.message
    );

    return res.status(500).json({
      error: 'Could not check this order. Please try again.'
    });
  }
}
