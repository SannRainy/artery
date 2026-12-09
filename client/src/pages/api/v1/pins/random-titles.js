import { getDb } from '../../../../lib/server/db';
import { methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    const randomPins = await db('pins')
      .select('id', 'title')
      .orderByRaw('RANDOM()')
      .limit(5);

    return res.status(200).json(randomPins);
  } catch (err) {
    console.error(`[${timestamp}] Failed to fetch random pin titles:`, err.message);
    return res.status(500).json({
      error: { message: 'Failed to fetch random titles.', timestamp },
    });
  }
}
