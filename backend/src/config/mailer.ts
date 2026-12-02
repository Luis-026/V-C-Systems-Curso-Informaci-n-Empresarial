import nodemailer, { Transporter } from 'nodemailer';
import { env, isSmtpConfigured } from './env';

let cachedTransporter: Transporter | null = null;

export function getMailTransporter(): Transporter | null {
  if (!isSmtpConfigured()) {
    return null;
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.password,
      },
    });
  }

  return cachedTransporter;
}
