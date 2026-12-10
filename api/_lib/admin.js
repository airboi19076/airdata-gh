import { requireUser } from './wallet.js';

const ADMIN_EMAIL = 'samasumadu33@gmail.com';

export async function requireAdmin(req, res) {
  const user = await requireUser(req, res);

  if (!user || !user.id || !user.email) {
    return null;
  }

  if (String(user.email).trim().toLowerCase() !== ADMIN_EMAIL) {
    res.status(403).json({
      error: 'Administrator access required.'
    });
    return null;
  }

  return user;
}
