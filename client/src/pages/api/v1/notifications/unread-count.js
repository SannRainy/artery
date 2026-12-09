import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  try {
    const db = getDb();
    const result = await db('notifications')
      .where({ user_id: authUser.id, is_read: false })
      .count('id as count')
      .first();

    return res.status(200).json({
      unreadCount: parseInt(result?.count, 10) || 0,
    });
  } catch (err) {
    console.error('Unread count error:', err);
    return res.status(500).json({ error: { message: 'Gagal memuat jumlah notifikasi.' } });
  }
}
