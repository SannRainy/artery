import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    const user = await db('users')
      .where({ id: authUser.id })
      .select(
        'id',
        'username',
        'email',
        'avatar_url',
        'bio',
        'created_at',
        'location',
        'nationality',
        'date_of_birth',
        'profile_default_tab'
      )
      .first();

    if (!user) {
      return res.status(404).json({ error: { message: 'User not found', timestamp } });
    }

    return res.status(200).json(user);
  } catch (err) {
    console.error('Get user error:', err);
    return res.status(500).json({ error: { message: 'Internal server error', timestamp } });
  }
}
