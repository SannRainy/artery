import bcrypt from 'bcrypt';
import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const { currentPassword, newPassword } = req.body || {};

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: { message: 'All fields are required.' } });
  }

  try {
    const db = getDb();
    const user = await db('users').where({ id: authUser.id }).first();
    if (!user) {
      return res.status(404).json({ error: { message: 'User not found.' } });
    }

    const isValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: { message: 'Current password is incorrect.' } });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        error: { message: 'New password must be at least 6 characters long.' },
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    await db('users').where({ id: authUser.id }).update({ password_hash: newPasswordHash });

    return res.status(200).json({ message: 'Password changed successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ error: { message: 'Internal server error.' } });
  }
}
