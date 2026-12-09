import { getDb } from '../../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../../lib/server/auth';
import { ensureBoardPinsTable } from '../../../../../lib/server/boards';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const boardId = parseInt(req.query.id, 10);
  const { pinId } = req.body || {};
  const parsedPinId = parseInt(pinId, 10);

  if (Number.isNaN(boardId) || Number.isNaN(parsedPinId)) {
    return res.status(400).json({ error: { message: 'Board ID dan Pin ID harus valid.' } });
  }

  try {
    const db = getDb();
    await ensureBoardPinsTable(db);

    const board = await db('boards').where({ id: boardId }).first();
    if (!board) {
      return res.status(404).json({ error: { message: 'Board tidak ditemukan.' } });
    }
    if (board.user_id !== authUser.id) {
      return res.status(403).json({ error: { message: 'Anda tidak memiliki akses ke board ini.' } });
    }

    const pin = await db('pins').where({ id: parsedPinId }).first();
    if (!pin) {
      return res.status(404).json({ error: { message: 'Pin tidak ditemukan.' } });
    }

    const existing = await db('board_pins')
      .where({ board_id: boardId, pin_id: parsedPinId })
      .first();

    if (existing) {
      await db('board_pins').where({ id: existing.id }).del();
      return res.status(200).json({ saved: false, message: 'Pin dihapus dari board.' });
    }

    await db('board_pins').insert({ board_id: boardId, pin_id: parsedPinId });
    return res.status(200).json({ saved: true, message: 'Pin disimpan ke board!' });
  } catch (err) {
    console.error('Toggle board pin error:', err);
    return res.status(500).json({ error: { message: 'Gagal menyimpan pin ke board.' } });
  }
}
