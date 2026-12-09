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
    const conversations = await db('conversation_participants as cp1')
      .join('conversations as c', 'cp1.conversation_id', 'c.id')
      .join('conversation_participants as cp2', 'c.id', 'cp2.conversation_id')
      .join('users as u', 'cp2.user_id', 'u.id')
      .leftJoin('messages as m', function () {
        this.on('c.id', '=', 'm.conversation_id').andOn(
          db.raw('m.id = (SELECT MAX(id) FROM messages WHERE conversation_id = c.id)')
        );
      })
      .where('cp1.user_id', authUser.id)
      .where('cp2.user_id', '!=', authUser.id)
      .select(
        'c.id as conversationId',
        'u.id as participantId',
        'u.username as participantUsername',
        'u.avatar_url as participantAvatar',
        'm.text as lastMessage',
        'm.created_at as lastMessageTime'
      )
      .orderBy('c.updated_at', 'desc');

    return res.status(200).json(conversations);
  } catch (err) {
    console.error('Error fetching conversations:', err);
    return res.status(500).json({ error: 'Gagal mengambil percakapan.' });
  }
}
