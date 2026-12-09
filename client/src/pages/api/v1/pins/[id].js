import { getDb } from '../../../../lib/server/db';
import { getOptionalUser, methodNotAllowed } from '../../../../lib/server/auth';

const pinBasicColumns = [
  'p.id',
  'p.title',
  'p.description',
  'p.image_url',
  'p.created_at',
  'p.updated_at',
  'p.user_id',
];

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
    const pinData = await db('pins as p')
      .where('p.id', id)
      .join('users as u', 'p.user_id', 'u.id')
      .select(...pinBasicColumns, 'u.username as user_username', 'u.avatar_url as user_avatar_url')
      .first();

    if (!pinData) {
      return res.status(404).json({ error: { message: 'Pin not found', timestamp } });
    }

    const tags = await db('pin_tags')
      .join('tags', 'pin_tags.tag_id', 'tags.id')
      .where('pin_tags.pin_id', id)
      .select('tags.id', 'tags.name');

    const commentsData = await db('pin_comments as pc')
      .join('users as u', 'pc.user_id', 'u.id')
      .where('pc.pin_id', id)
      .select('pc.id', 'pc.text', 'pc.created_at', 'u.id as uid', 'u.username', 'u.avatar_url')
      .orderBy('pc.created_at', 'asc');

    const formattedComments = commentsData.map((c) => ({
      id: c.id,
      text: c.text,
      created_at: c.created_at,
      user: { id: c.uid, username: c.username, avatar_url: c.avatar_url },
    }));

    const [likeCountResult, followerCountResult] = await Promise.all([
      db('pin_likes').where({ pin_id: id }).count('id as count').first(),
      db('follows').where({ following_id: pinData.user_id }).count('id as count').first(),
    ]);
    const like_count = likeCountResult ? parseInt(likeCountResult.count, 10) : 0;
    const follower_count = followerCountResult ? parseInt(followerCountResult.count, 10) : 0;

    let is_liked = false;
    let is_following = false;
    if (currentAuthenticatedUserId) {
      const [userLike, userFollow] = await Promise.all([
        db('pin_likes').where({ pin_id: id, user_id: currentAuthenticatedUserId }).first(),
        db('follows')
          .where({ follower_id: currentAuthenticatedUserId, following_id: pinData.user_id })
          .first(),
      ]);
      is_liked = !!userLike;
      is_following = !!userFollow;
    }

    return res.status(200).json({
      ...pinData,
      user: {
        id: pinData.user_id,
        username: pinData.user_username,
        avatar_url: pinData.user_avatar_url,
        is_following,
        follower_count,
      },
      tags: tags || [],
      comments: formattedComments || [],
      like_count,
      comment_count: formattedComments.length,
      is_liked,
    });
  } catch (err) {
    console.error(`[${timestamp}] Failed to fetch pin details:`, err.message);
    return res.status(500).json({
      error: { message: 'Failed to fetch pin details.', timestamp },
    });
  }
}
