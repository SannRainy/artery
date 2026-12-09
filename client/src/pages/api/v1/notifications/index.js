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
    const notifications = await db('notifications as n')
      .join('users as actor', 'n.actor_id', 'actor.id')
      .leftJoin('pins as p', 'n.entity_id', 'p.id')
      .where('n.user_id', authUser.id)
      .orderBy('n.created_at', 'desc')
      .select(
        'n.id',
        'n.type',
        'n.entity_id',
        'n.is_read',
        'n.created_at',
        'actor.id as actorId',
        'actor.username as actorUsername',
        'actor.avatar_url as actorAvatar',
        'p.image_url as pinThumbnail'
      );

    return res.status(200).json(notifications);
  } catch (err) {
    console.error('Gagal mengambil notifikasi:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
