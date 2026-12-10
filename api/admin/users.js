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

    const users = await sql`
      SELECT
        u.id,
        u.name,
        u.email,
        u."emailVerified" AS "emailVerified",
        u."createdAt" AS "createdAt",
        p.phone
      FROM neon_auth."user" u
      LEFT JOIN public.airdata_customer_profiles p
        ON p.user_id = u.id
      ORDER BY u."createdAt" DESC
      LIMIT 1000
    `;

    return res.status(200).json({
      success: true,
      users
    });
  } catch (error) {
    console.error('Admin users error:', error.message);

    return res.status(500).json({
      error: 'Could not load registered customers.'
    });
  }
}
