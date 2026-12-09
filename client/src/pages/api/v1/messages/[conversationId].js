import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const { conversationId } = req.query;

  if (req.method === 'GET') {
    try {
      const db = getDb();
      const messages = await db('messages')
        .where({ conversation_id: conversationId })
        .join('users', 'messages.sender_id', 'users.id')
        .select('messages.*', 'users.id as userId', 'users.username', 'users.avatar_url')
        .orderBy('messages.created_at', 'asc');

      const formattedMessages = messages.map((msg) => ({
        id: msg.id,
        text: msg.text,
        created_at: msg.created_at,
        sender_id: msg.sender_id,
        user: {
          id: msg.userId,
          username: msg.username,
          avatar_url: msg.avatar_url,
        },
      }));

      return res.status(200).json(formattedMessages);
    } catch (err) {
      console.error(`Error fetching messages for conversation ${conversationId}:`, err);
      return res.status(500).json({ error: 'Gagal mengambil pesan.' });
    }
  }

  if (req.method === 'POST') {
    const { text } = req.body || {};
    if (!text || text.trim() === '') {
      return res.status(400).json({ error: 'Teks tidak boleh kosong.' });
    }

    try {
      const db = getDb();
      const [newMessageId] = await db('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: authUser.id,
          text: text.trim(),
        })
        .returning('id');

      await db('conversations').where({ id: conversationId }).update({ updated_at: db.fn.now() });

      const fullNewMessage = await db('messages')
        .where('messages.id', newMessageId?.id || newMessageId)
        .join('users', 'messages.sender_id', 'users.id')
        .select('messages.*', 'users.id as userId', 'users.username', 'users.avatar_url')
        .first();

      return res.status(201).json({
        id: fullNewMessage.id,
        text: fullNewMessage.text,
        created_at: fullNewMessage.created_at,
        sender_id: fullNewMessage.sender_id,
        user: {
          id: fullNewMessage.userId,
          username: fullNewMessage.username,
          avatar_url: fullNewMessage.avatar_url,
        },
      });
    } catch (err) {
      console.error('Error sending message:', err);
      return res.status(500).json({ error: 'Gagal mengirim pesan.' });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
