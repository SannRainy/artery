import { getDb } from '../../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const { id } = req.query;
  const targetUserId = parseInt(id, 10);
  const currentUserId = authUser.id;
  const timestamp = new Date().toISOString();

  if (isNaN(targetUserId)) {
    return res.status(400).json({ error: { message: 'Invalid target user ID.', timestamp } });
  }

  if (targetUserId === currentUserId) {
    return res.status(400).json({ error: { message: 'Cannot follow yourself', timestamp } });
  }

  try {
    const db = getDb();
    const existingFollow = await db('follows')
      .where({ follower_id: currentUserId, following_id: targetUserId })
      .first();

    if (existingFollow) {
      await db('follows').where({ id: existingFollow.id }).del();
      return res.status(200).json({ following: false });
    }

    await db('follows').insert({
      follower_id: currentUserId,
      following_id: targetUserId,
      created_at: db.fn.now(),
    });

    await db('notifications').insert({
      user_id: targetUserId,
      actor_id: currentUserId,
      type: 'follow',
      entity_id: currentUserId,
    });

    return res.status(200).json({ following: true });
  } catch (err) {
    console.error(`[${timestamp}] Follow error:`, err);
    return res.status(500).json({ error: { message: 'Internal server error', timestamp } });
  }
}
