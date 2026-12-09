import { getDb } from '../../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const { id: pinIdParam } = req.query;
  const userId = authUser.id;
  const { text } = req.body || {};
  const timestamp = new Date().toISOString();

  if (!text || text.trim() === '') {
    return res.status(400).json({ error: { message: 'Comment text cannot be empty', timestamp } });
  }

  try {
    const db = getDb();
    const pin = await db('pins').where({ id: pinIdParam }).first();
    if (!pin) {
      return res.status(404).json({ error: { message: 'Pin not found', timestamp } });
    }

    const [inserted] = await db('pin_comments')
      .insert({
        pin_id: parseInt(pinIdParam, 10),
        user_id: userId,
        text: text.trim(),
        created_at: new Date(),
      })
      .returning('id');

    const insertedCommentId = inserted?.id || inserted;
    if (!insertedCommentId) {
      return res.status(500).json({
        error: { message: 'Failed to create comment, ID retrieval failed.', timestamp },
      });
    }

    const newCommentData = await db('pin_comments as pc')
      .where('pc.id', insertedCommentId)
      .join('users as u', 'pc.user_id', 'u.id')
      .select('pc.id', 'pc.text', 'pc.created_at', 'u.id as uid', 'u.username', 'u.avatar_url')
      .first();

    if (!newCommentData) {
      return res.status(500).json({
        error: { message: 'Failed to fetch comment after creation.', timestamp },
      });
    }

    if (pin.user_id !== userId) {
      await db('notifications').insert({
        user_id: pin.user_id,
        actor_id: userId,
        type: 'comment',
        entity_id: pinIdParam,
      });
    }

    return res.status(201).json({
      id: newCommentData.id,
      text: newCommentData.text,
      created_at: newCommentData.created_at,
      user: {
        id: newCommentData.uid,
        username: newCommentData.username,
        avatar_url: newCommentData.avatar_url,
      },
    });
  } catch (err) {
    console.error(`[${timestamp}] Error adding comment:`, err.message);
    return res.status(500).json({
      error: { message: 'Failed to add comment.', details: err.message, timestamp },
    });
  }
}
