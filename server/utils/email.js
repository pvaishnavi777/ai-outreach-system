import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

export default async function sendEmail(to, subject, text) {
  // Use a secure robust transporter. These credentials can be replaced with Mailtrap/Sendgrid later!
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.ethereal.email',
    port: process.env.EMAIL_PORT || 587,
    auth: {
      user: process.env.EMAIL_USER || 'mock_user', 
      pass: process.env.EMAIL_PASS || 'mock_pass', 
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_USER || '"AI Outreach" <noreply@example.com>',
    to: to,
    subject: subject,
    text: text,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email dispatched to ${to} [Message ID: ${info.messageId}]`);
    return info;
  } catch (error) {
    console.error(`Email dispatch failed to ${to} ->`, error.message);
    throw error;
  }
}
