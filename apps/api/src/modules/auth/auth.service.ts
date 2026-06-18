import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { RedisService } from '../../infra/redis/redis.service';
import { MailService } from '../../infra/mail/mail.service';
import { TokenService } from './token.service';
import { CaptchaService } from './captcha.service';
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth.dto';

const ARGON2_OPTS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 19456, // 19 MiB (OWASP baseline)
  timeCost: 2,
  parallelism: 1,
};

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_SECONDS = 900; // 15 min lockout window

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly mail: MailService,
    private readonly tokens: TokenService,
    private readonly captcha: CaptchaService,
  ) {}

  private hashToken(t: string): string {
    return createHash('sha256').update(t).digest('hex');
  }

  async register(dto: RegisterDto, ip?: string): Promise<{ id: string }> {
    if (!(await this.captcha.verify(dto.captchaToken, ip))) {
      throw new BadRequestException('Captcha verification failed');
    }
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      // Avoid user enumeration: respond as if created, but do nothing.
      return { id: 'pending' };
    }

    const passwordHash = await argon2.hash(dto.password, ARGON2_OPTS);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        displayName: dto.displayName,
        countryCode: dto.countryCode?.toUpperCase(),
        spokenLanguages: dto.spokenLanguages ?? [],
      },
      select: { id: true, email: true },
    });

    await this.issueEmailVerification(user.id, user.email);
    return { id: user.id };
  }

  private async issueEmailVerification(userId: string, email: string): Promise<void> {
    const token = randomBytes(32).toString('base64url');
    await this.prisma.verificationToken.create({
      data: {
        userId,
        type: 'EMAIL_VERIFICATION',
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
      },
    });
    await this.mail.sendVerification(email, token);
  }

  async verifyEmail(token: string): Promise<void> {
    const record = await this.prisma.verificationToken.findUnique({
      where: { tokenHash: this.hashToken(token) },
    });
    if (!record || record.type !== 'EMAIL_VERIFICATION' || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired token');
    }
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
      this.prisma.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);
  }

  async login(dto: LoginDto, ctx: { userAgent?: string; ip?: string }) {
    const attemptKey = `login:attempts:${dto.email.toLowerCase()}:${ctx.ip ?? 'unknown'}`;
    const attempts = await this.redis.hit(attemptKey, LOGIN_WINDOW_SECONDS);
    if (attempts > MAX_LOGIN_ATTEMPTS) {
      throw new HttpException('Too many attempts. Try again later.', HttpStatus.TOO_MANY_REQUESTS);
    }
    // require captcha after a few failures
    if (attempts > 3 && !(await this.captcha.verify(dto.captchaToken, ctx.ip))) {
      throw new BadRequestException('Captcha required');
    }

    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    // constant-ish work even if user missing (mitigate timing/enumeration)
    const valid = user
      ? await argon2.verify(user.passwordHash, dto.password).catch(() => false)
      : await argon2.hash(dto.password, ARGON2_OPTS).then(() => false);

    if (!user || !valid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.status === 'BANNED' || user.status === 'DELETED') {
      throw new ForbiddenException('Account is not active');
    }

    await this.redis.del(attemptKey);
    const tokens = await this.tokens.issuePair(user, ctx);
    return { user, tokens };
  }

  async refresh(presented: string, ctx: { userAgent?: string; ip?: string }) {
    return this.tokens.rotate(presented, ctx);
  }

  async logout(presented: string): Promise<void> {
    await this.tokens.revoke(presented);
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) return; // do not reveal existence
    const token = randomBytes(32).toString('base64url');
    await this.prisma.verificationToken.create({
      data: {
        userId: user.id,
        type: 'PASSWORD_RESET',
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + 3600 * 1000),
      },
    });
    await this.mail.sendPasswordReset(user.email, token);
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const record = await this.prisma.verificationToken.findUnique({
      where: { tokenHash: this.hashToken(dto.token) },
    });
    if (!record || record.type !== 'PASSWORD_RESET' || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired token');
    }
    const passwordHash = await argon2.hash(dto.password, ARGON2_OPTS);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      this.prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);
    // invalidate all sessions after password change
    await this.tokens.revokeAllForUser(record.userId);
  }
}
