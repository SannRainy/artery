import { getDb } from '../../../../lib/server/db';
import { getOptionalUser, methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const { q = '' } = req.query;

  try {
    const db = getDb();
    const currentUser = getOptionalUser(req);
    const currentUserId = currentUser ? currentUser.id : null;
    let query = db('users')
      .where('username', 'ilike', `%${q}%`)
      .select(
        'id',
        'username',
        'avatar_url',
        currentUserId
          ? db.raw(
              'EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = users.id) as is_following',
              [currentUserId]
            )
          : db.raw('false as is_following')
      )
      .limit(10);

    if (currentUserId) {
      query = query.whereNot('id', currentUserId);
    }

    const users = await query;
    return res.status(200).json(users);
  } catch (error) {
    console.error('Error searching users:', error);
    return res.status(500).json({ error: 'Gagal mencari pengguna.' });
  }
}
