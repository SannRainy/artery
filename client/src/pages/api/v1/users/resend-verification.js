import crypto from 'crypto';
import { getDb } from '../../../../lib/server/db';
import { sendEmail } from '../../../../lib/server/email';
import { methodNotAllowed } from '../../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: { message: 'Email is required' } });
  }

  try {
    const db = getDb();
    const user = await db('users').where({ email }).first();

    if (!user) {
      return res.status(200).json({
        message: 'If an account with that email exists, a new verification link has been sent.',
      });
    }

    if (user.is_verified) {
      return res.status(400).json({ error: { message: 'This account is already verified.' } });
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenExpires = new Date(Date.now() + 3600000);

    await db('users').where({ id: user.id }).update({
      verification_token: verificationToken,
      verification_token_expires: tokenExpires,
    });

    const baseUrl =
      process.env.FRONTEND_URL ||
      process.env.NEXT_PUBLIC_BASE_URL ||
      (req.headers.host ? `https://${req.headers.host}` : '');
    const verificationUrl = `${baseUrl}/verify-email/${verificationToken}`;

    await sendEmail({
      to: email,
      subject: 'Selamat Datang! Verifikasi Akun Artery Anda',
      html: `
        <h1>Selamat Datang di Artery!</h1>
        <p>Silakan klik link di bawah ini untuk memverifikasi email Anda:</p>
        <a href="${verificationUrl}">${verificationUrl}</a>
        <p>Link ini akan kedaluwarsa dalam 1 jam.</p>
      `,
    });

    return res.status(200).json({
      message: 'If an account with that email exists, a new verification link has been sent.',
    });
  } catch (err) {
    console.error('Resend verification error:', err);
    return res.status(500).json({
      error: { message: 'An internal error occurred. Please try again later.' },
    });
  }
}
