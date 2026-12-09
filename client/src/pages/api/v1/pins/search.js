import { getDb } from '../../../../lib/server/db';
import { getOptionalUser, methodNotAllowed } from '../../../../lib/server/auth';

const pinBasicColumns = [
  'p.id',
  'p.title',
  'p.description',
  'p.image_url',
  'p.created_at',
  'p.updated_at',
  'p.user_id',
];

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const timestamp = new Date().toISOString();

  let { query, page = 1, limit = 30 } = req.query;
  page = parseInt(page, 10);
  limit = parseInt(limit, 10);
  if (isNaN(page) || page < 1) page = 1;
  if (isNaN(limit) || limit < 1 || limit > 100) limit = 30;
  const offset = (page - 1) * limit;

  if (!query || query.trim() === '') {
    return res.status(400).json({ error: { message: 'Search query is required.' } });
  }

  try {
    const db = getDb();
    const currentUser = getOptionalUser(req);
    const currentAuthenticatedUserId = currentUser ? currentUser.id : null;
    const searchTerm = `%${query.trim()}%`;

    const searchResultsData = await db('pins as p')
      .join('users as u', 'p.user_id', 'u.id')
      .leftJoin('pin_tags as pt', 'p.id', 'pt.pin_id')
      .leftJoin('tags as t', 'pt.tag_id', 't.id')
      .select(
        ...pinBasicColumns,
        'u.username as user_username',
        'u.avatar_url as user_avatar_url',
        db.raw('(SELECT COUNT(*) FROM pin_likes WHERE pin_likes.pin_id = p.id) as like_count'),
        db.raw('(SELECT COUNT(*) FROM pin_comments WHERE pin_comments.pin_id = p.id) as comment_count')
      )
      .where(function () {
        this.where('p.title', 'ilike', searchTerm)
          .orWhere('p.description', 'ilike', searchTerm)
          .orWhere('t.name', 'ilike', searchTerm);
      })
      .groupBy(...pinBasicColumns, 'u.username', 'u.avatar_url')
      .orderBy('p.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    const totalPinsResult = await db('pins as p_count')
      .leftJoin('pin_tags as pt_count', 'p_count.id', 'pt_count.pin_id')
      .leftJoin('tags as t_count', 'pt_count.tag_id', 't_count.id')
      .where(function () {
        this.where('p_count.title', 'ilike', searchTerm)
          .orWhere('p_count.description', 'ilike', searchTerm)
          .orWhere('t_count.name', 'ilike', searchTerm);
      })
      .countDistinct('p_count.id as total')
      .first();

    const totalPins = totalPinsResult ? parseInt(totalPinsResult.total, 10) : 0;

    let processedResults = [];
    if (searchResultsData.length > 0) {
      const pinIds = searchResultsData.map((p) => p.id);
      const tagsData = await db('pin_tags as pt_sr')
        .join('tags as t_sr', 'pt_sr.tag_id', 't_sr.id')
        .whereIn('pt_sr.pin_id', pinIds)
        .select('pt_sr.pin_id', 't_sr.id as tag_id', 't_sr.name as tag_name');

      const userLikesData = currentAuthenticatedUserId
        ? await db('pin_likes')
            .whereIn('pin_id', pinIds)
            .andWhere('user_id', currentAuthenticatedUserId)
            .select('pin_id')
        : [];

      const likedPinIds = new Set(userLikesData.map((like) => like.pin_id));

      processedResults = searchResultsData.map((pin) => ({
        ...pin,
        tags: tagsData
          .filter((tag) => tag.pin_id === pin.id)
          .map((tag) => ({ id: tag.tag_id, name: tag.tag_name })),
        user: {
          id: pin.user_id,
          username: pin.user_username,
          avatar_url: pin.user_avatar_url,
        },
        like_count: parseInt(pin.like_count, 10) || 0,
        comment_count: parseInt(pin.comment_count, 10) || 0,
        is_liked: currentAuthenticatedUserId ? likedPinIds.has(pin.id) : false,
      }));
    }

    return res.status(200).json({
      data: processedResults,
      pagination: {
        page,
        limit,
        totalItems: totalPins,
        totalPages: Math.ceil(totalPins / limit),
      },
    });
  } catch (err) {
    console.error(`[${timestamp}] Failed to search pins:`, err.message);
    return res.status(500).json({
      error: { message: 'Failed to search pins.', timestamp },
    });
  }
}
