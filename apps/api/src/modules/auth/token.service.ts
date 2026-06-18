import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, createHash, randomUUID } from 'crypto';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { AppConfig } from '../../config/configuration';

export interface AccessPayload {
  sub: string;
  email: string;
  role: string;
  emailVerified: boolean;
}

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string; // opaque; only its hash is stored
  refreshExpiresAt: Date;
}

// Refresh tokens are opaque random strings; only SHA-256 hashes are persisted.
// Rotation: each use issues a new token in the same "family". Re-use of an
// already-rotated token revokes the whole family (theft detection).
@Injectable()
export class TokenService {
  private readonly jwtCfg: AppConfig['jwt'];

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.jwtCfg = config.get<AppConfig['jwt']>('jwt')!;
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async issuePair(
    user: { id: string; email: string; role: string; emailVerified: boolean },
    ctx: { userAgent?: string; ip?: string; familyId?: string },
  ): Promise<IssuedTokens> {
    const payload: AccessPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
    };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.jwtCfg.accessSecret,
      expiresIn: this.jwtCfg.accessTtl,
    });

    const refreshToken = randomBytes(48).toString('base64url');
    const refreshExpiresAt = new Date(Date.now() + this.jwtCfg.refreshTtl * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hash(refreshToken),
        familyId: ctx.familyId ?? randomUUID(),
        userAgent: ctx.userAgent,
        ipAddress: ctx.ip,
        expiresAt: refreshExpiresAt,
      },
    });

    return { accessToken, refreshToken, refreshExpiresAt };
  }

  /** Validate + rotate. Throws on expired/revoked/reused tokens. */
  async rotate(
    presented: string,
    ctx: { userAgent?: string; ip?: string },
  ): Promise<IssuedTokens & { userId: string }> {
    const tokenHash = this.hash(presented);
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Re-use of a revoked token => credential theft. Kill the whole family.
    if (record.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: record.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    const next = await this.issuePair(
      {
        id: record.user.id,
        email: record.user.email,
        role: record.user.role,
        emailVerified: record.user.emailVerified,
      },
      { ...ctx, familyId: record.familyId },
    );

    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date(), replacedById: null },
    });

    return { ...next, userId: record.user.id };
  }

  async revoke(presented: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hash(presented), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
