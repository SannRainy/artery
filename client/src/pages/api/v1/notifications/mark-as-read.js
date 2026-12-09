import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  try {
    const db = getDb();
    await db('notifications')
      .where({ user_id: authUser.id, is_read: false })
      .update({ is_read: true });

    return res.status(200).json({ message: 'Semua notifikasi ditandai terbaca.' });
  } catch (err) {
    console.error('Gagal menandai notifikasi:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
