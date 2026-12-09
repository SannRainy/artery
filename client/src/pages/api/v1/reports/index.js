import { getDb } from '../../../../lib/server/db';
import { requireAuth, methodNotAllowed } from '../../../../lib/server/auth';
import { ensureSocialTables } from '../../../../lib/server/social';

const ALLOWED_TARGET_TYPES = new Set(['pin', 'comment', 'user']);
const ALLOWED_REASONS = new Set(['spam', 'harassment', 'inappropriate', 'copyright', 'other']);

export default async function handler(req, res) {
  const authUser = requireAuth(req, res);
  if (!authUser) return;

  try {
    const db = getDb();
    await ensureSocialTables(db);

    if (req.method === 'POST') {
      const { targetType, targetId, reason, details = '' } = req.body || {};
      const parsedTargetId = parseInt(targetId, 10);

      if (!ALLOWED_TARGET_TYPES.has(targetType) || Number.isNaN(parsedTargetId)) {
        return res.status(400).json({ error: { message: 'Target laporan tidak valid.' } });
      }
      if (!ALLOWED_REASONS.has(reason)) {
        return res.status(400).json({ error: { message: 'Alasan laporan tidak valid.' } });
      }

      const [report] = await db('reports')
        .insert({
          reporter_id: authUser.id,
          target_type: targetType,
          target_id: parsedTargetId,
          reason,
          details: String(details || '').trim().slice(0, 1000),
          status: 'pending',
        })
        .returning('*');

      return res.status(201).json({
        message: 'Laporan Anda telah diterima dan akan ditinjau.',
        report,
      });
    }

    if (req.method === 'GET') {
      const reports = await db('reports')
        .where({ reporter_id: authUser.id })
        .orderBy('created_at', 'desc')
        .limit(50);
      return res.status(200).json(reports);
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (err) {
    console.error('Reports API error:', err);
    return res.status(500).json({ error: { message: 'Gagal memproses laporan.' } });
  }
}
