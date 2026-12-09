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
    const tags = await db('tags').select('*').orderBy('name', 'asc');
    return res.status(200).json(tags);
  } catch (err) {
    console.error(`[${timestamp}] Failed to fetch tags:`, err.message);
    return res.status(500).json({
      error: { message: 'Failed to fetch tags', timestamp },
    });
  }
}
