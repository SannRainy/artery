import { getDb } from '../../../../../lib/server/db';
import { getOptionalUser, methodNotAllowed } from '../../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const { id } = req.query;
  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    const currentUser = getOptionalUser(req);
    const currentAuthenticatedUserId = currentUser ? currentUser.id : null;

    const likedPinsData = await db('pin_likes as pl')
      .join('pins as p', 'pl.pin_id', 'p.id')
      .join('users as u', 'p.user_id', 'u.id')
      .where('pl.user_id', id)
      .select(
        'p.id',
        'p.title',
        'p.description',
        'p.image_url',
        'p.created_at',
        'p.user_id',
        'u.username as user_username',
        'u.avatar_url as user_avatar_url',
        db.raw('(SELECT COUNT(*) FROM pin_likes WHERE pin_likes.pin_id = p.id) as like_count'),
        db.raw('(SELECT COUNT(*) FROM pin_comments WHERE pin_comments.pin_id = p.id) as comment_count')
      )
      .orderBy('pl.created_at', 'desc');

    const pinIds = likedPinsData.map((p) => p.id);
    const currentUserLikes =
      currentAuthenticatedUserId && pinIds.length
        ? await db('pin_likes')
            .whereIn('pin_id', pinIds)
            .andWhere('user_id', currentAuthenticatedUserId)
            .select('pin_id')
        : [];
    const likedSet = new Set(currentUserLikes.map((l) => l.pin_id));

    const formatted = likedPinsData.map((pin) => ({
      ...pin,
      user: {
        id: pin.user_id,
        username: pin.user_username,
        avatar_url: pin.user_avatar_url,
      },
      like_count: parseInt(pin.like_count, 10) || 0,
      comment_count: parseInt(pin.comment_count, 10) || 0,
      is_liked: likedSet.has(pin.id),
    }));

    return res.status(200).json(formatted);
  } catch (err) {
    console.error(`[${timestamp}] Get liked pins error:`, err.message);
    return res.status(500).json({ error: { message: 'Failed to fetch liked pins.', timestamp } });
  }
}
