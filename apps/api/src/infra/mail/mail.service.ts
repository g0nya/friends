import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';
import { AppConfig } from '../../config/configuration';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;
  private readonly webUrl: string;

  constructor(config: ConfigService) {
    const smtp = config.get<AppConfig['smtp']>('smtp')!;
    this.from = smtp.from;
    this.webUrl = config.get<AppConfig['api']>('api')!.webUrl;
    this.transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: smtp.user ? { user: smtp.user, pass: smtp.password } : undefined,
    });
  }

  async sendVerification(to: string, token: string, locale: 'en' | 'ru' = 'en'): Promise<void> {
    const link = `${this.webUrl}/${locale}/verify-email?token=${token}`;
    const subject = locale === 'ru' ? 'Подтвердите email' : 'Confirm your email';
    await this.send(to, subject, `<p><a href="${link}">${link}</a></p>`);
  }

  async sendPasswordReset(to: string, token: string, locale: 'en' | 'ru' = 'en'): Promise<void> {
    const link = `${this.webUrl}/${locale}/reset-password?token=${token}`;
    const subject = locale === 'ru' ? 'Сброс пароля' : 'Reset your password';
    await this.send(to, subject, `<p><a href="${link}">${link}</a></p>`);
  }

  private async send(to: string, subject: string, html: string): Promise<void> {
    try {
      await this.transporter.sendMail({ from: this.from, to, subject, html });
    } catch (err) {
      this.logger.error(`Failed to send mail to ${to}`, err as Error);
      // queued retry would go through BullMQ in production
    }
  }
}
