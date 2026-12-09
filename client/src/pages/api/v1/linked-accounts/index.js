import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  const authUser = requireAuth(req, res);
  if (!authUser) return;

  if (req.method === 'GET') {
    try {
      const db = getDb();
      const linkedUsers = await db('linked_accounts')
        .where('managing_user_id', authUser.id)
        .join('users', 'linked_accounts.linked_user_id', 'users.id')
        .select('users.id', 'users.username', 'users.avatar_url');

      return res.status(200).json(linkedUsers);
    } catch (error) {
      console.error('Error fetching linked accounts:', error);
      return res.status(500).json({ error: 'Failed to fetch linked accounts' });
    }
  }

  if (req.method === 'POST') {
    const { linkedUserId } = req.body || {};
    const managingUserId = authUser.id;

    if (!linkedUserId) {
      return res.status(400).json({ error: 'Linked user ID is required.' });
    }
    if (linkedUserId === managingUserId) {
      return res.status(400).json({ error: 'You cannot link your own account.' });
    }

    try {
      const db = getDb();
      const newLink = {
        managing_user_id: managingUserId,
        linked_user_id: linkedUserId,
      };

      const existing = await db('linked_accounts').where(newLink).first();
      if (existing) {
        return res.status(409).json({ error: 'This account is already linked.' });
      }

      await db('linked_accounts').insert(newLink);

      const linkedUser = await db('users')
        .where({ id: linkedUserId })
        .select('id', 'username', 'avatar_url')
        .first();

      return res.status(201).json(linkedUser);
    } catch (error) {
      console.error('Error linking account:', error);
      return res.status(500).json({ error: 'Failed to link account.' });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
