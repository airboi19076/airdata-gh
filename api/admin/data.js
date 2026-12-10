import { getDatabase } from '../_lib/wallet.js';
import { requireAdmin } from '../_lib/admin.js';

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
          status,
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
          d.status,
          d.created_at
        FROM public.data_orders d
        LEFT JOIN neon_auth."user" u
          ON u.id = d.user_id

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
        LEFT JOIN neon_auth."user" u
          ON u.id = w.user_id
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
        LEFT JOIN neon_auth."user" u
          ON u.id = t.user_id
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
            (SELECT COUNT(*) FROM public.results_checker_orders)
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
    console.error('Admin data loading error:', error.message);

    return res.status(500).json({
      error: 'Could not load the live administrator records.'
    });
  }
}
