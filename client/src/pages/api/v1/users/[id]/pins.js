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
    const pins = await db('pins')
      .where({ user_id: id })
      .select('id', 'title', 'description', 'image_url', 'created_at')
      .orderBy('created_at', 'desc');

    return res.status(200).json(pins);
  } catch (err) {
    console.error(`[${timestamp}] Get user pins error:`, err.message);
    return res.status(500).json({
      error: { message: 'Failed to fetch user pins.', timestamp },
    });
  }
}
