import { getDb } from '../../../../../lib/server/db';
import { getOptionalUser, methodNotAllowed } from '../../../../../lib/server/auth';
import { ensureBoardPinsTable } from '../../../../../lib/server/boards';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const { id } = req.query;
  const targetUserId = parseInt(id, 10);
  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    await ensureBoardPinsTable(db);
    const currentUser = getOptionalUser(req);
    const isOwner = currentUser && currentUser.id === targetUserId;

    const query = db('boards as b')
      .where('b.user_id', id)
      .select(
        'b.id',
        'b.title',
        'b.description',
        'b.is_private',
        'b.created_at',
        db.raw('(SELECT COUNT(*) FROM board_pins bp WHERE bp.board_id = b.id) as pin_count'),
        db.raw(
          '(SELECT p.image_url FROM board_pins bp JOIN pins p ON p.id = bp.pin_id WHERE bp.board_id = b.id ORDER BY bp.created_at DESC LIMIT 1) as cover_image'
        )
      )
      .orderBy('b.created_at', 'desc');

    if (!isOwner) {
      query.andWhere('b.is_private', false);
    }

    const boards = await query;
    const formatted = boards.map((b) => ({
      ...b,
      pin_count: parseInt(b.pin_count, 10) || 0,
    }));

    return res.status(200).json(formatted);
  } catch (err) {
    console.error(`[${timestamp}] Get boards error:`, err);
    return res.status(500).json({ error: { message: 'Internal server error', timestamp } });
  }
}
