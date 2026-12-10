import { requireAdmin } from '../_lib/admin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: 'Method not allowed.'
    });
  }

  const admin = await requireAdmin(req, res);

  if (!admin) return;

  return res.status(200).json({
    success: true,
    authorised: true,
    email: admin.email
  });
}
