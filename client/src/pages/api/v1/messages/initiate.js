import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const { recipientId } = req.body || {};
  const senderId = authUser.id;

  if (!recipientId) {
    return res.status(400).json({ error: 'Recipient ID is required.' });
  }
  if (recipientId === senderId) {
    return res.status(400).json({ error: 'Cannot start a conversation with yourself.' });
  }

  try {
    const db = getDb();
    const existingConversation = await db('conversation_participants as cp1')
      .join('conversation_participants as cp2', 'cp1.conversation_id', 'cp2.conversation_id')
      .where('cp1.user_id', senderId)
      .where('cp2.user_id', recipientId)
      .select('cp1.conversation_id')
      .first();

    if (existingConversation) {
      return res.status(200).json({ conversationId: existingConversation.conversation_id });
    }

    const newConversation = await db.transaction(async (trx) => {
      const [conversation] = await trx('conversations').insert({}).returning('id');
      const conversationId = conversation?.id || conversation;

      await trx('conversation_participants').insert([
        { user_id: senderId, conversation_id: conversationId },
        { user_id: recipientId, conversation_id: conversationId },
      ]);

      return { conversationId };
    });

    return res.status(201).json(newConversation);
  } catch (err) {
    console.error('Error initiating conversation:', err);
    return res.status(500).json({ error: 'Failed to initiate conversation.' });
  }
}
