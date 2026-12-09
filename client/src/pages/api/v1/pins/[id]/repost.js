import { getDb } from '../../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../../lib/server/auth';
import { ensureSocialTables } from '../../../../../lib/server/social';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  const pinId = parseInt(req.query.id, 10);
  if (Number.isNaN(pinId)) {
    return res.status(400).json({ error: { message: 'Pin ID tidak valid.' } });
  }

  const { quoteText = '', remove = false } = req.body || {};

  try {
    const db = getDb();
    await ensureSocialTables(db);

    const pin = await db('pins').where({ id: pinId }).first();
    if (!pin) {
      return res.status(404).json({ error: { message: 'Pin tidak ditemukan.' } });
    }

    const existing = await db('pin_reposts')
      .where({ pin_id: pinId, user_id: authUser.id })
      .first();

    let reposted = false;
    const cleanQuote = String(quoteText || '').trim().slice(0, 280);

    if (existing && (remove || !cleanQuote)) {
      await db('pin_reposts').where({ id: existing.id }).del();
      reposted = false;
    } else if (existing) {
      await db('pin_reposts').where({ id: existing.id }).update({ quote_text: cleanQuote });
      reposted = true;
    } else {
      await db('pin_reposts').insert({
        pin_id: pinId,
        user_id: authUser.id,
        quote_text: cleanQuote,
      });
      reposted = true;

      if (pin.user_id !== authUser.id) {
        await db('notifications').insert({
          user_id: pin.user_id,
          actor_id: authUser.id,
          type: 'repost',
          entity_id: pinId,
        });
      }
    }

    const countResult = await db('pin_reposts').where({ pin_id: pinId }).count('id as count').first();
    return res.status(200).json({
      reposted,
      repost_count: parseInt(countResult?.count, 10) || 0,
      quote_text: reposted ? cleanQuote : '',
      message: reposted ? 'Pin berhasil di-repost!' : 'Repost dibatalkan.',
    });
  } catch (err) {
    console.error('Repost pin error:', err);
    return res.status(500).json({ error: { message: 'Gagal memproses repost.' } });
  }
}
