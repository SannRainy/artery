import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getDb } from '../../../../lib/server/db';
import { getJwtSecret, methodNotAllowed } from '../../../../lib/server/auth';
import { applyRateLimit } from '../../../../lib/server/rateLimit';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  if (!applyRateLimit(req, res, { keyPrefix: 'auth:login', windowMs: 5 * 60 * 1000, max: 10 })) {
    return;
  }

  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: { message: 'Email and password required', timestamp } });
    }

    const user = await db('users').where({ email }).first();
    if (!user) {
      return res.status(401).json({ error: { message: 'Invalid credentials', timestamp } });
    }

    if (!user.is_verified) {
      return res.status(401).json({
        error: { message: 'Akun Anda belum diverifikasi. Silakan cek email Anda.' },
      });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: { message: 'Invalid credentials', timestamp } });
    }

    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      return res.status(500).json({ error: { message: 'Server misconfiguration', timestamp } });
    }

    const token = jwt.sign({ id: user.id }, jwtSecret, { expiresIn: '1h' });

    return res.status(200).json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar_url: user.avatar_url,
        bio: user.bio,
        created_at: user.created_at,
      },
      token,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: { message: 'Internal server error', timestamp } });
  }
}
