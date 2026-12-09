import jwt from 'jsonwebtoken';
import { getDb } from '../../../../lib/server/db';
import { getJwtSecret, methodNotAllowed } from '../../../../lib/server/auth';
import { sendEmail, isEmailConfigured } from '../../../../lib/server/email';
import { applyRateLimit } from '../../../../lib/server/rateLimit';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  if (!applyRateLimit(req, res, { keyPrefix: 'auth:forgot', windowMs: 15 * 60 * 1000, max: 5 })) {
    return;
  }

  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: { message: 'Email wajib diisi.' } });
  }

  const jwtSecret = getJwtSecret();
  if (!jwtSecret) {
    return res.status(500).json({ error: { message: 'Server misconfiguration.' } });
  }

  try {
    const db = getDb();
    const user = await db('users').where({ email: String(email).trim() }).first();

    if (!user) {
      if (isEmailConfigured()) {
        return res.status(200).json({
          emailSent: true,
          message: 'Jika email terdaftar, link reset password telah dikirim.',
        });
      }
      return res.status(404).json({
        error: { message: 'Akun dengan email tersebut tidak ditemukan.' },
      });
    }

    const pwdSig = user.password_hash ? user.password_hash.slice(-12) : '';
    const resetToken = jwt.sign(
      { id: user.id, purpose: 'password_reset', pwdSig },
      jwtSecret,
      { expiresIn: '30m' }
    );

    const baseUrl =
      process.env.FRONTEND_URL ||
      process.env.NEXT_PUBLIC_BASE_URL ||
      (req.headers.host
        ? `${req.headers['x-forwarded-proto'] || (req.headers.host.includes('localhost') ? 'http' : 'https')}://${req.headers.host}`
        : '');
    const resetUrl = `${baseUrl}/reset-password/${resetToken}`;

    let emailSent = false;
    if (isEmailConfigured()) {
      try {
        await sendEmail({
          to: user.email,
          subject: 'Reset Password Akun Artery Anda',
          html: `
            <h1>Reset Password Artery</h1>
            <p>Anda meminta reset password. Klik link di bawah ini untuk membuat password baru:</p>
            <a href="${resetUrl}">${resetUrl}</a>
            <p>Link ini berlaku selama 30 menit.</p>
          `,
        });
        emailSent = true;
      } catch (emailError) {
        console.error(`Failed to send reset password email to ${user.email}:`, emailError);
      }
    }

    if (!emailSent) {
      return res.status(200).json({
        emailSent: false,
        message: 'Email API belum tersedia. Gunakan kode reset password backup berikut.',
        backupReset: {
          code: resetToken,
          url: `/reset-password/${resetToken}`,
        },
      });
    }

    return res.status(200).json({
      emailSent: true,
      message: 'Link reset password telah dikirim ke email Anda.',
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({
      error: { message: 'Terjadi kesalahan server. Silakan coba lagi.' },
    });
  }
}
