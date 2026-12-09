import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'DELETE') {
    return methodNotAllowed(res, ['DELETE']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const { linkedUserId } = req.query;
  const managingUserId = authUser.id;

  try {
    const db = getDb();
    const deletedCount = await db('linked_accounts')
      .where({
        managing_user_id: managingUserId,
        linked_user_id: linkedUserId,
      })
      .del();

    if (deletedCount === 0) {
      return res.status(404).json({ error: 'Linked account not found.' });
    }

    return res.status(200).json({ message: 'Account unlinked successfully.' });
  } catch (error) {
    console.error('Error unlinking account:', error);
    return res.status(500).json({ error: 'Failed to unlink account.' });
  }
}
