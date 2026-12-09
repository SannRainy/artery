import { getDb } from '../../../../../lib/server/db';
import { methodNotAllowed } from '../../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const { id } = req.query;
  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    const [pins, boards] = await Promise.all([
      db('pins').where({ user_id: id }).select('id', 'title', 'created_at', db.raw("'pin' as type")),
      db('boards')
        .where({ user_id: id })
        .select('id', 'title', 'created_at', db.raw("'board' as type")),
    ]);

    const activities = [...pins, ...boards]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 20);

    return res.status(200).json(activities);
  } catch (err) {
    console.error(`[${timestamp}] Get activity error:`, err);
    return res.status(500).json({ error: { message: 'Internal server error', timestamp } });
  }
}
