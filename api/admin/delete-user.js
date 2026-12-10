import { getDatabase } from '../_lib/wallet.js';
import { requireAdmin } from '../_lib/admin.js';

const ADMIN_EMAIL = 'samasumadu33@gmail.com';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: 'Method not allowed.'
    });
  }

  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const userId = String(req.body?.userId || '').trim();

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return res.status(400).json({
      error: 'A valid customer ID is required.'
    });
  }

  try {
    const sql = await getDatabase();

    const deleted = await sql`
      DELETE FROM neon_auth."user"
      WHERE id = ${userId}::uuid
        AND lower(email) <> ${ADMIN_EMAIL}
      RETURNING id, name, email
    `;

    if (!deleted.length) {
      return res.status(404).json({
        error: 'Customer account was not found or cannot be deleted.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Customer account deleted successfully.',
      user: deleted[0]
    });
  } catch (error) {
    console.error('Admin customer deletion error:', error.message);

    return res.status(500).json({
      error: 'Could not delete this customer account.'
    });
  }
}
