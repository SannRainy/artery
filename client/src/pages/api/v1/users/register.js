import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { getDb } from '../../../../lib/server/db';
import { sendEmail, isEmailConfigured } from '../../../../lib/server/email';
import { methodNotAllowed } from '../../../../lib/server/auth';
import { applyRateLimit } from '../../../../lib/server/rateLimit';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  if (!applyRateLimit(req, res, { keyPrefix: 'auth:register', windowMs: 15 * 60 * 1000, max: 5 })) {
    return;
  }

  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    const { username, email, password } = req.body || {};

    if (!username || !email || !password) {
      return res.status(400).json({ error: { message: 'Missing required fields', timestamp } });
    }

    const existingUser = await db('users').where({ email }).orWhere({ username }).first();
    if (existingUser) {
      return res.status(400).json({ error: { message: 'User already exists', timestamp } });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [userIdResult] = await db('users')
      .insert({
        username,
        email,
        password_hash: hashedPassword,
        is_verified: false,
        avatar_url:
          'https://weuskrczzjbswnpsgbmp.supabase.co/storage/v1/object/public/avatars/default-avatar.gif',
        bio: '',
      })
      .returning('id');

    const userId = userIdResult?.id || userIdResult;
    if (!userId) {
      throw new Error('User registration failed, could not retrieve userId.');
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenExpires = new Date(Date.now() + 3600000);

    await db('users').where({ id: userId }).update({
      verification_token: verificationToken,
      verification_token_expires: tokenExpires,
    });

    const baseUrl =
      process.env.FRONTEND_URL ||
      process.env.NEXT_PUBLIC_BASE_URL ||
      (req.headers.host
        ? `${req.headers['x-forwarded-proto'] || (req.headers.host.includes('localhost') ? 'http' : 'https')}://${req.headers.host}`
        : '');
    const verificationUrl = `${baseUrl}/verify-email/${verificationToken}`;

    let emailSent = false;
    if (isEmailConfigured()) {
      try {
        await sendEmail({
          to: email,
          subject: 'Verifikasi Akun Artery Anda',
          html: `<h1>Selamat Datang di Artery!</h1><p>Silakan klik link di bawah ini untuk memverifikasi email Anda:</p><a href="${verificationUrl}">${verificationUrl}</a><p>Link ini akan kedaluwarsa dalam 1 jam.</p>`,
        });
        emailSent = true;
      } catch (emailError) {
        console.error(`Failed to send verification email to ${email}:`, emailError);
      }
    }

    if (!emailSent) {
      return res.status(201).json({
        success: true,
        emailSent: false,
        message: 'Registrasi berhasil! Email API belum tersedia, gunakan kode verifikasi backup berikut.',
        backupVerification: {
          code: verificationToken,
          url: `/verify-email/${verificationToken}`,
        },
      });
    }

    return res.status(201).json({
      success: true,
      emailSent: true,
      message: 'Registrasi berhasil. Silakan cek email Anda untuk verifikasi.',
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: { message: 'Internal server error', timestamp } });
  }
}
