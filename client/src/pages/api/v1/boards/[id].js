import { getDb } from '../../../../lib/server/db';
import { getOptionalUser, requireAuth, methodNotAllowed } from '../../../../lib/server/auth';
import { ensureBoardPinsTable } from '../../../../lib/server/boards';

export default async function handler(req, res) {
  const { id } = req.query;
  const boardId = parseInt(id, 10);
  if (Number.isNaN(boardId)) {
    return res.status(400).json({ error: { message: 'ID board tidak valid.' } });
  }

  try {
    const db = getDb();
    await ensureBoardPinsTable(db);

    if (req.method === 'GET') {
      const currentUser = getOptionalUser(req);
      const board = await db('boards as b')
        .join('users as u', 'b.user_id', 'u.id')
        .where('b.id', boardId)
        .select(
          'b.id',
          'b.title',
          'b.description',
          'b.is_private',
          'b.user_id',
          'b.created_at',
          'u.username as owner_username',
          'u.avatar_url as owner_avatar_url'
        )
        .first();

      if (!board) {
        return res.status(404).json({ error: { message: 'Board tidak ditemukan.' } });
      }

      if (board.is_private && currentUser?.id !== board.user_id) {
        return res.status(403).json({ error: { message: 'Board ini bersifat privat.' } });
      }

      const pinsData = await db('board_pins as bp')
        .join('pins as p', 'bp.pin_id', 'p.id')
        .join('users as u', 'p.user_id', 'u.id')
        .where('bp.board_id', boardId)
        .select(
          'p.id',
          'p.title',
          'p.description',
          'p.image_url',
          'p.created_at',
          'p.user_id',
          'u.username as user_username',
          'u.avatar_url as user_avatar_url',
          db.raw('(SELECT COUNT(*) FROM pin_likes WHERE pin_likes.pin_id = p.id) as like_count'),
          db.raw('(SELECT COUNT(*) FROM pin_comments WHERE pin_comments.pin_id = p.id) as comment_count')
        )
        .orderBy('bp.created_at', 'desc');

      const pins = pinsData.map((pin) => ({
        ...pin,
        user: {
          id: pin.user_id,
          username: pin.user_username,
          avatar_url: pin.user_avatar_url,
        },
        like_count: parseInt(pin.like_count, 10) || 0,
        comment_count: parseInt(pin.comment_count, 10) || 0,
      }));

      return res.status(200).json({ ...board, pins });
    }

    if (req.method === 'DELETE') {
      const authUser = requireAuth(req, res);
      if (!authUser) return;

      const board = await db('boards').where({ id: boardId }).first();
      if (!board) {
        return res.status(404).json({ error: { message: 'Board tidak ditemukan.' } });
      }
      if (board.user_id !== authUser.id) {
        return res.status(403).json({ error: { message: 'Tidak memiliki izin menghapus board ini.' } });
      }

      await db('boards').where({ id: boardId }).del();
      return res.status(200).json({ message: 'Board berhasil dihapus.' });
    }

    return methodNotAllowed(res, ['GET', 'DELETE']);
  } catch (err) {
    console.error('Board detail error:', err);
    return res.status(500).json({ error: { message: 'Gagal memuat detail board.' } });
  }
}
