import nodemailer from 'nodemailer';

export function isEmailConfigured() {
  return Boolean(process.env.SENDGRID_API_KEY && process.env.SENDER_EMAIL);
}

export async function sendEmail({ to, subject, html }) {
  if (!isEmailConfigured()) {
    throw new Error('Email service is not configured.');
  }

  const transporter = nodemailer.createTransport({
    service: 'SendGrid',
    auth: {
      user: 'apikey',
      pass: process.env.SENDGRID_API_KEY,
    },
  });

  await transporter.sendMail({
    from: `Artery Project <${process.env.SENDER_EMAIL}>`,
    to,
    subject,
    html,
  });
}
