import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../../config/configuration';

// Cloudflare Turnstile server-side verification (anti-bot).
@Injectable()
export class CaptchaService {
  private readonly logger = new Logger(CaptchaService.name);
  private readonly cfg: AppConfig['turnstile'];

  constructor(config: ConfigService) {
    this.cfg = config.get<AppConfig['turnstile']>('turnstile')!;
  }

  async verify(token: string | undefined, ip?: string): Promise<boolean> {
    if (!this.cfg.enabled) return true; // disabled in local/dev
    if (!token) return false;
    try {
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: this.cfg.secretKey, response: token, remoteip: ip }),
      });
      const data = (await res.json()) as { success: boolean };
      return data.success === true;
    } catch (err) {
      this.logger.error('Turnstile verification failed', err as Error);
      return false;
    }
  }
}
