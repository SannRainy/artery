import { getDb } from '../../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const { id: pinId } = req.query;
  const userId = authUser.id;
  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    const pin = await db('pins').where({ id: pinId }).first();
    if (!pin) {
      return res.status(404).json({ error: { message: 'Pin not found', timestamp } });
    }

    const existingLike = await db('pin_likes').where({ pin_id: pinId, user_id: userId }).first();
    let newLikeStatus;

    if (existingLike) {
      await db('pin_likes').where({ id: existingLike.id }).del();
      newLikeStatus = false;
    } else {
      await db('pin_likes').insert({ pin_id: pinId, user_id: userId, created_at: new Date() });
      newLikeStatus = true;
    }

    if (newLikeStatus === true && pin.user_id !== userId) {
      await db('notifications').insert({
        user_id: pin.user_id,
        actor_id: userId,
        type: 'like',
        entity_id: pinId,
      });
    }

    const [likeCountResult] = await db('pin_likes').where({ pin_id: pinId }).count('id as count');

    return res.status(200).json({
      message: `Pin ${newLikeStatus ? 'liked' : 'unliked'} successfully`,
      liked: newLikeStatus,
      new_like_count: parseInt(likeCountResult.count, 10) || 0,
    });
  } catch (err) {
    console.error(`[${timestamp}] Error toggling like:`, err.message);
    return res.status(500).json({ error: { message: 'Failed to toggle like.', timestamp } });
  }
}
