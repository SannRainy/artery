import crypto from 'crypto';
import { getDb } from '../../../../lib/server/db';
import { sendEmail, isEmailConfigured } from '../../../../lib/server/email';
import { methodNotAllowed } from '../../../../lib/server/auth';
import { applyRateLimit } from '../../../../lib/server/rateLimit';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  if (!applyRateLimit(req, res, { keyPrefix: 'auth:resend', windowMs: 15 * 60 * 1000, max: 5 })) {
    return;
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
      (req.headers.host
        ? `${req.headers['x-forwarded-proto'] || (req.headers.host.includes('localhost') ? 'http' : 'https')}://${req.headers.host}`
        : '');
    const verificationUrl = `${baseUrl}/verify-email/${verificationToken}`;

    let emailSent = false;
    if (isEmailConfigured()) {
      try {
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
        emailSent = true;
      } catch (emailError) {
        console.error(`Failed to resend verification email to ${email}:`, emailError);
      }
    }

    if (!emailSent) {
      return res.status(200).json({
        emailSent: false,
        message: 'Email API belum tersedia. Gunakan kode verifikasi backup berikut.',
        backupVerification: {
          code: verificationToken,
          url: `/verify-email/${verificationToken}`,
        },
      });
    }

    return res.status(200).json({
      emailSent: true,
      message: 'If an account with that email exists, a new verification link has been sent.',
    });
  } catch (err) {
    console.error('Resend verification error:', err);
    return res.status(500).json({
      error: { message: 'An internal error occurred. Please try again later.' },
    });
  }
}
