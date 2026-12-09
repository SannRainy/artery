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
    const boards = await db('boards')
      .where({ user_id: id })
      .select('id', 'title', 'description', 'is_private', 'created_at')
      .orderBy('created_at', 'desc');

    return res.status(200).json(boards);
  } catch (err) {
    console.error(`[${timestamp}] Get boards error:`, err);
    return res.status(500).json({ error: { message: 'Internal server error', timestamp } });
  }
}
