import { getDb } from '../../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../../lib/server/auth';
import { ensureSocialTables } from '../../../../../lib/server/social';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const commentId = parseInt(req.query.id, 10);
  if (Number.isNaN(commentId)) {
    return res.status(400).json({ error: { message: 'Comment ID tidak valid.' } });
  }

  try {
    const db = getDb();
    await ensureSocialTables(db);

    const comment = await db('pin_comments').where({ id: commentId }).first();
    if (!comment) {
      return res.status(404).json({ error: { message: 'Komentar tidak ditemukan.' } });
    }

    const existing = await db('comment_likes')
      .where({ comment_id: commentId, user_id: authUser.id })
      .first();

    let liked = false;
    if (existing) {
      await db('comment_likes').where({ id: existing.id }).del();
    } else {
      await db('comment_likes').insert({
        comment_id: commentId,
        user_id: authUser.id,
      });
      liked = true;
    }

    const countResult = await db('comment_likes')
      .where({ comment_id: commentId })
      .count('id as count')
      .first();

    return res.status(200).json({
      liked,
      like_count: parseInt(countResult?.count, 10) || 0,
    });
  } catch (err) {
    console.error('Toggle comment like error:', err);
    return res.status(500).json({ error: { message: 'Gagal memproses like komentar.' } });
  }
}
