import { getDb } from '../../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const { tag, page = 1, limit = 30 } = req.query;
  const parsedPage = parseInt(page, 10) || 1;
  const parsedLimit = parseInt(limit, 10) || 30;
  const offset = (parsedPage - 1) * parsedLimit;
  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    const tagName = String(tag).toLowerCase();

    const pins = await db('pin_tags')
      .join('tags', 'pin_tags.tag_id', 'tags.id')
      .join('pins', 'pin_tags.pin_id', 'pins.id')
      .where('tags.name', tagName)
      .select('pins.*')
      .orderBy('pins.created_at', 'desc')
      .limit(parsedLimit)
      .offset(offset);

    const total = await db('pin_tags')
      .join('tags', 'pin_tags.tag_id', 'tags.id')
      .where('tags.name', tagName)
      .count('* as count')
      .first();

    return res.status(200).json({
      data: pins,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total: parseInt(total.count, 10) || 0,
      },
    });
  } catch (err) {
    console.error(`[${timestamp}] Failed to fetch pins for tag '${tag}':`, err.message);
    return res.status(500).json({
      error: { message: 'Failed to fetch pins for tag', timestamp },
    });
  }
}
