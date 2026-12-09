import { getDb } from '../../../../../lib/server/db';
import { methodNotAllowed } from '../../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const { token } = req.query;

  try {
    const db = getDb();
    const user = await db('users')
      .where({ verification_token: token })
      .andWhere('verification_token_expires', '>', new Date())
      .first();

    if (!user) {
      return res.status(400).json({
        error: { message: 'Token verifikasi tidak valid atau sudah kedaluwarsa.' },
      });
    }

    await db('users').where({ id: user.id }).update({
      is_verified: true,
      verification_token: null,
      verification_token_expires: null,
    });

    return res.status(200).json({ message: 'Email berhasil diverifikasi!' });
  } catch (err) {
    console.error('Email verification error:', err);
    return res.status(500).json({ error: { message: 'Gagal memverifikasi email.' } });
  }
}
