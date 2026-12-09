import { getDb } from '../../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../../lib/server/auth';
import { ensureSocialTables } from '../../../../../lib/server/social';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const { id: pinIdParam } = req.query;
  const userId = authUser.id;
  const { text, parentId = null } = req.body || {};
  const timestamp = new Date().toISOString();

  if (!text || text.trim() === '') {
    return res.status(400).json({ error: { message: 'Comment text cannot be empty', timestamp } });
  }

  try {
    const db = getDb();
    await ensureSocialTables(db);
    const parsedPinId = parseInt(pinIdParam, 10);
    const pin = await db('pins').where({ id: parsedPinId }).first();
    if (!pin) {
      return res.status(404).json({ error: { message: 'Pin not found', timestamp } });
    }

    let validParentComment = null;
    if (parentId !== null && parentId !== undefined) {
      const parsedParentId = parseInt(parentId, 10);
      validParentComment = await db('pin_comments')
        .where({ id: parsedParentId, pin_id: parsedPinId })
        .first();
      if (!validParentComment) {
        return res.status(400).json({ error: { message: 'Parent comment not found', timestamp } });
      }
    }

    const [inserted] = await db('pin_comments')
      .insert({
        pin_id: parsedPinId,
        user_id: userId,
        parent_id: validParentComment ? validParentComment.id : null,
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
      .select('pc.id', 'pc.text', 'pc.parent_id', 'pc.created_at', 'u.id as uid', 'u.username', 'u.avatar_url')
      .first();

    if (!newCommentData) {
      return res.status(500).json({
        error: { message: 'Failed to fetch comment after creation.', timestamp },
      });
    }

    if (validParentComment && validParentComment.user_id !== userId) {
      await db('notifications').insert({
        user_id: validParentComment.user_id,
        actor_id: userId,
        type: 'reply',
        entity_id: parsedPinId,
      });
    } else if (pin.user_id !== userId) {
      await db('notifications').insert({
        user_id: pin.user_id,
        actor_id: userId,
        type: 'comment',
        entity_id: parsedPinId,
      });
    }

    return res.status(201).json({
      id: newCommentData.id,
      text: newCommentData.text,
      parent_id: newCommentData.parent_id || null,
      like_count: 0,
      is_liked: false,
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
