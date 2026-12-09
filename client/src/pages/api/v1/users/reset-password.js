import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getDb } from '../../../../lib/server/db';
import { getJwtSecret, methodNotAllowed } from '../../../../lib/server/auth';
import { applyRateLimit } from '../../../../lib/server/rateLimit';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  if (!applyRateLimit(req, res, { keyPrefix: 'auth:reset', windowMs: 15 * 60 * 1000, max: 10 })) {
    return;
  }

  const { token, newPassword } = req.body || {};
  if (!token || !newPassword) {
    return res.status(400).json({
      error: { message: 'Token dan password baru wajib diisi.' },
    });
  }

  if (String(newPassword).length < 6) {
    return res.status(400).json({
      error: { message: 'Password baru minimal 6 karakter.' },
    });
  }

  const jwtSecret = getJwtSecret();
  if (!jwtSecret) {
    return res.status(500).json({ error: { message: 'Server misconfiguration.' } });
  }

  try {
    let decoded;
    try {
      decoded = jwt.verify(String(token).trim(), jwtSecret);
    } catch {
      return res.status(400).json({
        error: { message: 'Token reset password tidak valid atau sudah kedaluwarsa.' },
      });
    }

    if (decoded?.purpose !== 'password_reset' || !decoded?.id) {
      return res.status(400).json({
        error: { message: 'Token reset password tidak valid.' },
      });
    }

    const db = getDb();
    const user = await db('users').where({ id: decoded.id }).first();
    if (!user) {
      return res.status(404).json({ error: { message: 'Pengguna tidak ditemukan.' } });
    }

    const currentSig = user.password_hash ? user.password_hash.slice(-12) : '';
    if (decoded.pwdSig !== currentSig) {
      return res.status(400).json({
        error: { message: 'Token reset password sudah digunakan atau tidak valid.' },
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    await db('users').where({ id: user.id }).update({
      password_hash: newPasswordHash,
      updated_at: new Date(),
    });

    return res.status(200).json({
      message: 'Password berhasil direset! Silakan login dengan password baru Anda.',
    });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({
      error: { message: 'Gagal mereset password. Silakan coba lagi.' },
    });
  }
}
