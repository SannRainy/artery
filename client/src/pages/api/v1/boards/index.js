import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';
import { ensureBoardPinsTable } from '../../../../lib/server/boards';

export default async function handler(req, res) {
  const authUser = requireAuth(req, res);
  if (!authUser) return;

  try {
    const db = getDb();
    await ensureBoardPinsTable(db);

    if (req.method === 'GET') {
      const { pinId } = req.query;
      const boards = await db('boards as b')
        .where('b.user_id', authUser.id)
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

      let savedBoardIds = new Set();
      if (pinId) {
        const savedRows = await db('board_pins as bp')
          .join('boards as b', 'bp.board_id', 'b.id')
          .where('b.user_id', authUser.id)
          .andWhere('bp.pin_id', parseInt(pinId, 10))
          .select('bp.board_id');
        savedBoardIds = new Set(savedRows.map((r) => r.board_id));
      }

      const formatted = boards.map((b) => ({
        ...b,
        pin_count: parseInt(b.pin_count, 10) || 0,
        has_pin: pinId ? savedBoardIds.has(b.id) : false,
      }));

      return res.status(200).json(formatted);
    }

    if (req.method === 'POST') {
      const { title, description = '', is_private = false } = req.body || {};
      if (!title || String(title).trim().length === 0) {
        return res.status(400).json({ error: { message: 'Judul board wajib diisi.' } });
      }
      if (String(title).trim().length > 100) {
        return res.status(400).json({ error: { message: 'Judul board maksimal 100 karakter.' } });
      }

      const [created] = await db('boards')
        .insert({
          title: String(title).trim(),
          description: description ? String(description).trim().slice(0, 500) : '',
          is_private: Boolean(is_private),
          user_id: authUser.id,
        })
        .returning('*');

      return res.status(201).json({
        ...created,
        pin_count: 0,
        cover_image: null,
        has_pin: false,
      });
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (err) {
    console.error('Boards API error:', err);
    return res.status(500).json({ error: { message: 'Gagal memproses board.' } });
  }
}
