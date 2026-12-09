import bcrypt from 'bcrypt';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { getDb } from '../../../../lib/server/db';
import { getJwtSecret, methodNotAllowed } from '../../../../lib/server/auth';
import { applyRateLimit } from '../../../../lib/server/rateLimit';

const DEMO_EMAIL = 'demo@arteryproject.me';
const DEMO_USERNAME = 'artery_demo';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  if (!applyRateLimit(req, res, { keyPrefix: 'auth:demo', windowMs: 5 * 60 * 1000, max: 15 })) {
    return;
  }

  const jwtSecret = getJwtSecret();
  if (!jwtSecret) {
    return res.status(500).json({ error: { message: 'Server misconfiguration' } });
  }

  try {
    const db = getDb();
    let user = await db('users').where({ email: DEMO_EMAIL }).first();

    if (!user) {
      const randomPassword = crypto.randomBytes(16).toString('hex');
      const passwordHash = await bcrypt.hash(randomPassword, 10);

      const [inserted] = await db('users')
        .insert({
          username: DEMO_USERNAME,
          email: DEMO_EMAIL,
          password_hash: passwordHash,
          is_verified: true,
          avatar_url: '/img/default-avatar.png',
          bio: 'Akun demo interaktif untuk menjelajahi Artery Project.',
        })
        .returning('*');
      user = inserted;
    } else if (!user.is_verified) {
      await db('users').where({ id: user.id }).update({ is_verified: true });
    }

    const token = jwt.sign({ id: user.id }, jwtSecret, { expiresIn: '2h' });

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
    console.error('Demo login error:', err);
    return res.status(500).json({ error: { message: 'Gagal masuk ke akun demo.' } });
  }
}
