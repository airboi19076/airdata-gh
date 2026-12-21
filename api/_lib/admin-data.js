
import { getDatabase } from './wallet.js';
import { requireAdmin } from './admin.js';
import { creditAgentCommission } from './agent-commission.js';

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

// Check existing paid orders with King Flexy.
// This function ONLY checks order status. It never purchases data again.
async function syncGuestOrderStatuses(sql) {
  const supplierKey = String(
    process.env.KINGFLEXY_API_KEY || ''
  ).replace(/\s+/g, '');

  const mode = String(
    process.env.PAYSTACK_MODE || 'live'
  ).trim().toLowerCase();

  if (!supplierKey || mode !== 'live') return;

  const activeOrders = await sql`
    SELECT reference
    FROM public.guest_data_orders
    WHERE payment_status = 'paid'
      AND (
        LOWER(COALESCE(status, '')) IN (
          'pending',
          'queued',
          'blacklisted',
          'processing',
          'submitting',
          'awaiting_confirmation'
        )
        OR LOWER(COALESCE(supplier_status, '')) IN (
          'pending',
          'queued',
          'blacklisted',
          'processing',
          'submitting',
          'awaiting_confirmation'
        )
        OR status IS DISTINCT FROM supplier_status
      )
    ORDER BY updated_at ASC
    LIMIT 10
  `;

  await Promise.all(activeOrders.map(async order => {
    try {
      const response = await fetch(
        `https://api.kingflexygh.com/api/v2/orders/${encodeURIComponent(order.reference)}`,
        {
          method: 'GET',
          headers: {
            Authorization: supplierKey,
            Accept: 'application/json'
          }
        }
      );

      if (!response.ok) return;

      const result = await response.json();

      if (result?.success !== true || !result?.data) return;

      const data = result.data;
      const status = String(data.status || '').toLowerCase();

      if (!ALLOWED_STATUSES.includes(status)) return;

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
        WHERE reference = ${order.reference}
          AND payment_status = 'paid'
      `;

      if (status === 'completed') {
        await creditAgentCommission(sql, order.reference);
      }

    } catch (error) {
      console.error(
        'Admin supplier status sync failed:',
        order.reference,
        error?.message || error
      );
    }
  }));
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({
      error: 'Method not allowed.'
    });
  }

  const admin = await requireAdmin(req, res);
  if (!admin) return;

  try {
    const sql = await getDatabase();

    // Update supplier statuses before returning admin records.
    await syncGuestOrderStatuses(sql);

    const [orders, wallets, deposits, counts] = await Promise.all([
      sql`
        SELECT
          reference,
          'Data Bundle'::text AS category,
          network || ' ' || volume_gb::text || 'GB' AS item,
          recipient,
          customer_email,
          retail_price_pesewas::bigint AS amount_pesewas,
          payment_status,
          COALESCE(NULLIF(supplier_status, ''), status) AS status,
          created_at
        FROM public.guest_data_orders

        UNION ALL

        SELECT
          d.reference,
          'Registered Data'::text AS category,
          d.network || ' ' || d.volume_gb::text || 'GB' AS item,
          d.recipient,
          u.email AS customer_email,
          d.retail_price_pesewas::bigint AS amount_pesewas,
          'not tracked'::text AS payment_status,
          COALESCE(NULLIF(d.supplier_status, ''), d.status) AS status,
          d.created_at
        FROM public.data_orders d
        LEFT JOIN neon_auth."user" u ON u.id = d.user_id

        UNION ALL

        SELECT
          reference,
          'AFA Registration'::text AS category,
          'MTN AFA Registration'::text AS item,
          NULL::text AS recipient,
          customer_email,
          amount_pesewas::bigint AS amount_pesewas,
          payment_status,
          status,
          created_at
        FROM public.afa_registration_orders

        UNION ALL

        SELECT
          reference,
          'Results Checker'::text AS category,
          type_name || ' x' || quantity::text AS item,
          customer_phone AS recipient,
          customer_email,
          amount_pesewas::bigint AS amount_pesewas,
          payment_status,
          status,
          created_at
        FROM public.results_checker_orders
        UNION ALL

        SELECT
          reference,
          'Airtime'::text AS category,
          network || ' Airtime GH₵' || airtime_amount::text AS item,
          beneficiary_phone AS recipient,
          customer_email,
          retail_price_pesewas::bigint AS amount_pesewas,
          payment_status,
          COALESCE(NULLIF(supplier_status, ''), status) AS status,
          created_at
        FROM public.airtime_orders
        ORDER BY created_at DESC
        LIMIT 500
      `,

      sql`
        SELECT
          w.user_id,
          w.balance_pesewas,
          w.updated_at,
          u.name,
          u.email
        FROM public.wallets w
        LEFT JOIN neon_auth."user" u ON u.id = w.user_id
        ORDER BY w.updated_at DESC
        LIMIT 500
      `,

      sql`
        SELECT
          t.id,
          t.user_id,
          t.amount_pesewas,
          t.currency,
          t.status,
          t.provider,
          t.reference,
          t.provider_reference,
          t.description,
          t.created_at,
          u.name,
          u.email
        FROM public.wallet_transactions t
        LEFT JOIN neon_auth."user" u ON u.id = t.user_id
        ORDER BY t.created_at DESC
        LIMIT 500
      `,

      sql`
        SELECT
          (SELECT COUNT(*) FROM neon_auth."user") AS users,
          (
                       (SELECT COUNT(*) FROM public.guest_data_orders) +
            (SELECT COUNT(*) FROM public.data_orders) +
            (SELECT COUNT(*) FROM public.afa_registration_orders) +
            (SELECT COUNT(*) FROM public.results_checker_orders) +
            (SELECT COUNT(*) FROM public.airtime_orders)
          ) AS orders,
          (SELECT COUNT(*) FROM public.wallets) AS wallets,
          (SELECT COUNT(*) FROM public.wallet_transactions) AS deposits,
          (SELECT COUNT(*) FROM public.afa_registration_orders) AS afa,
          (SELECT COUNT(*) FROM public.results_checker_orders) AS checkers
      `
    ]);

    return res.status(200).json({
      success: true,
      overview: counts[0] || {},
      orders,
      wallets,
      deposits
    });

  } catch (error) {
    console.error('Admin data error:', error);

    return res.status(500).json({
      error: 'Could not load administrator data.'
    });
  }
}
