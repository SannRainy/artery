import { getDb } from '../../../../lib/server/db';
import { getOptionalUser, requireAuth, methodNotAllowed } from '../../../../lib/server/auth';
import { getSupabaseAdmin } from '../../../../lib/server/supabase';
import { ensureSocialTables } from '../../../../lib/server/social';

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
  if (req.method === 'DELETE') {
    const authUser = requireAuth(req, res);
    if (!authUser) return;

    const pinId = parseInt(req.query.id, 10);
    if (Number.isNaN(pinId)) {
      return res.status(400).json({ error: { message: 'Pin ID tidak valid.' } });
    }

    try {
      const db = getDb();
      const pin = await db('pins').where({ id: pinId }).first();
      if (!pin) {
        return res.status(404).json({ error: { message: 'Pin tidak ditemukan.' } });
      }
      if (pin.user_id !== authUser.id) {
        return res.status(403).json({ error: { message: 'Anda tidak memiliki izin menghapus pin ini.' } });
      }

      if (pin.image_url && pin.image_url.includes('supabase')) {
        try {
          const supabase = getSupabaseAdmin();
          const fileName = pin.image_url.split('/').pop();
          if (fileName) {
            await supabase.storage.from('pins').remove([fileName]);
          }
        } catch (storageErr) {
          console.warn('Gagal menghapus file dari Supabase Storage:', storageErr.message);
        }
      }

      await db('pins').where({ id: pinId }).del();
      return res.status(200).json({ message: 'Pin berhasil dihapus.' });
    } catch (err) {
      console.error('Delete pin error:', err);
      return res.status(500).json({ error: { message: 'Gagal menghapus pin.' } });
    }
  }

  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET', 'DELETE']);
  }

  const { id } = req.query;
  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    await ensureSocialTables(db);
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
      .select(
        'pc.id',
        'pc.text',
        'pc.parent_id',
        'pc.created_at',
        'u.id as uid',
        'u.username',
        'u.avatar_url',
        db.raw('(SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = pc.id) as like_count')
      )
      .orderBy('pc.created_at', 'asc');

    const commentIds = commentsData.map((c) => c.id);
    const likedCommentsRows =
      currentAuthenticatedUserId && commentIds.length
        ? await db('comment_likes')
            .whereIn('comment_id', commentIds)
            .andWhere('user_id', currentAuthenticatedUserId)
            .select('comment_id')
        : [];
    const likedCommentIds = new Set(likedCommentsRows.map((r) => r.comment_id));

    const formattedComments = commentsData.map((c) => ({
      id: c.id,
      text: c.text,
      parent_id: c.parent_id || null,
      like_count: parseInt(c.like_count, 10) || 0,
      is_liked: likedCommentIds.has(c.id),
      created_at: c.created_at,
      user: { id: c.uid, username: c.username, avatar_url: c.avatar_url },
    }));

    const [likeCountResult, followerCountResult, repostCountResult, repostsData] = await Promise.all([
      db('pin_likes').where({ pin_id: id }).count('id as count').first(),
      db('follows').where({ following_id: pinData.user_id }).count('id as count').first(),
      db('pin_reposts').where({ pin_id: id }).count('id as count').first(),
      db('pin_reposts as pr')
        .join('users as u', 'pr.user_id', 'u.id')
        .where('pr.pin_id', id)
        .select('pr.id', 'pr.quote_text', 'pr.created_at', 'u.id as uid', 'u.username', 'u.avatar_url')
        .orderBy('pr.created_at', 'desc')
        .limit(10),
    ]);
    const like_count = likeCountResult ? parseInt(likeCountResult.count, 10) : 0;
    const follower_count = followerCountResult ? parseInt(followerCountResult.count, 10) : 0;
    const repost_count = repostCountResult ? parseInt(repostCountResult.count, 10) : 0;

    let is_liked = false;
    let is_following = false;
    let is_reposted = false;
    if (currentAuthenticatedUserId) {
      const [userLike, userFollow, userRepost] = await Promise.all([
        db('pin_likes').where({ pin_id: id, user_id: currentAuthenticatedUserId }).first(),
        db('follows')
          .where({ follower_id: currentAuthenticatedUserId, following_id: pinData.user_id })
          .first(),
        db('pin_reposts').where({ pin_id: id, user_id: currentAuthenticatedUserId }).first(),
      ]);
      is_liked = !!userLike;
      is_following = !!userFollow;
      is_reposted = !!userRepost;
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
      reposts: repostsData.map((r) => ({
        id: r.id,
        quote_text: r.quote_text,
        created_at: r.created_at,
        user: { id: r.uid, username: r.username, avatar_url: r.avatar_url },
      })),
      like_count,
      comment_count: formattedComments.length,
      repost_count,
      is_liked,
      is_reposted,
    });
  } catch (err) {
    console.error(`[${timestamp}] Failed to fetch pin details:`, err.message);
    return res.status(500).json({
      error: { message: 'Failed to fetch pin details.', timestamp },
    });
  }
}
