
import { getDatabase, requireUser } from '../_lib/wallet.js';
import { creditAgentCommission } from '../_lib/agent-commission.js';

const ACTIVE_STATUSES = [
  'pending',
  'queued',
  'blacklisted',
  'processing',
  'submitting',
  'awaiting_confirmation'
];

const ALLOWED_STATUSES = [
  'pending',
  'queued',
  'blacklisted',
  'processing',
  'completed',
  'failed',
  'refunded'
];

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const customer = await requireUser(req, res);
  if (!customer) return;

  try {
    const sql = await getDatabase();

    let orders = await sql`
      SELECT
        reference,
        network,
        volume_gb,
        recipient,
        retail_price_pesewas,
        payment_status,
        status,
        supplier_status,
        replacement_reference,
        replacement_status,
        created_at,
        updated_at
      FROM public.guest_data_orders
      WHERE customer_user_id = ${customer.id}
      ORDER BY created_at DESC
      LIMIT 100
    `;

    // Check the five newest active paid orders with King Flexy.
    // This is GET-only. It never creates another supplier purchase.
    const supplierKey = String(
      process.env.KINGFLEXY_API_KEY || ''
    ).replace(/\s+/g, '');

    if (supplierKey) {
      const activeOrders = orders
        .filter(order => {
          const current = String(
            order.supplier_status || order.status || ''
          ).toLowerCase();

          return order.payment_status === 'paid' &&
            ACTIVE_STATUSES.includes(current);
        })
        .slice(0, 5);

      await Promise.all(activeOrders.map(async order => {
        try {
          const supplierResponse = await fetch(
            `https://api.kingflexygh.com/api/v2/orders/${encodeURIComponent(order.reference)}`,
            {
              method: 'GET',
              headers: {
                Authorization: supplierKey,
                Accept: 'application/json'
              }
            }
          );

          // Never submit a new purchase if an order lookup returns 404.
          if (!supplierResponse.ok) return;

          const supplierResult = await supplierResponse.json();

          if (
            supplierResult?.success !== true ||
            !supplierResult?.data
          ) return;

          const data = supplierResult.data;
          const supplierStatus = String(
            data.status || ''
          ).toLowerCase();

          if (!ALLOWED_STATUSES.includes(supplierStatus)) return;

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
            WHERE reference = ${order.reference}
              AND customer_user_id = ${customer.id}
              AND payment_status = 'paid'
          `;

          if (supplierStatus === 'completed') {
            await creditAgentCommission(sql, order.reference);
          }
        } catch (supplierError) {
          console.error(
            'King Flexy status sync failed:',
            supplierError?.message || supplierError
          );
        }
      }));

      // Fetch again so the customer sees the updated statuses.
      orders = await sql`
        SELECT
          reference,
          network,
          volume_gb,
          recipient,
          retail_price_pesewas,
          payment_status,
          status,
          supplier_status,
          replacement_reference,
          replacement_status,
          created_at,
          updated_at
        FROM public.guest_data_orders
        WHERE customer_user_id = ${customer.id}
        ORDER BY created_at DESC
        LIMIT 100
      `;
    }

    const paystackMode = String(
      process.env.PAYSTACK_MODE || 'test'
    ).trim().toLowerCase();

    const spendingRows = paystackMode === 'live'
      ? await sql`
          SELECT COALESCE(
            SUM(retail_price_pesewas), 0
          )::bigint AS total_spent_pesewas
          FROM public.guest_data_orders
          WHERE customer_user_id = ${customer.id}
            AND payment_provider = 'paystack'
            AND payment_status = 'paid'
            AND COALESCE(status, '') NOT IN (
              'failed', 'refunded', 'payment_failed',
              'awaiting_payment'
            )
            AND COALESCE(supplier_status, '') NOT IN (
              'failed', 'refunded'
            )
        `
      : [{ total_spent_pesewas: 0 }];

    return res.status(200).json({
      success: true,
      orders,
      totalSpentPesewas: Number(
        spendingRows[0]?.total_spent_pesewas || 0
      )
    });
  } catch (error) {
    console.error(
      'Customer orders lookup failed:',
      error?.message || error
    );

    return res.status(500).json({
      error: 'Could not load your orders right now.'
    });
  }
}
