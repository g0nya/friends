import { UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';

// Lightweight stubs for the injected collaborators.
const prisma = {
  user: { findUnique: jest.fn(), create: jest.fn() },
  verificationToken: { create: jest.fn() },
} as any;
const redis = { hit: jest.fn().mockResolvedValue(1), del: jest.fn() } as any;
const mail = { sendVerification: jest.fn() } as any;
const tokens = { issuePair: jest.fn().mockResolvedValue({ accessToken: 'a', refreshToken: 'r', refreshExpiresAt: new Date() }) } as any;
const captcha = { verify: jest.fn().mockResolvedValue(true) } as any;

describe('AuthService.login', () => {
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(prisma, redis, mail, tokens, captcha);
  });

  it('rejects unknown users without leaking which field was wrong', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      service.login({ email: 'nobody@x.io', password: 'whatever123' }, {}),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an invalid password', async () => {
    const passwordHash = await argon2.hash('CorrectHorse9', { type: argon2.argon2id });
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'a@b.io',
      role: 'USER',
      emailVerified: true,
      status: 'ACTIVE',
      passwordHash,
    });
    await expect(
      service.login({ email: 'a@b.io', password: 'WrongPassword1' }, {}),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('issues tokens on valid credentials and clears the attempt counter', async () => {
    const passwordHash = await argon2.hash('CorrectHorse9', { type: argon2.argon2id });
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'a@b.io',
      role: 'USER',
      emailVerified: true,
      status: 'ACTIVE',
      passwordHash,
    });
    const res = await service.login({ email: 'a@b.io', password: 'CorrectHorse9' }, { ip: '1.1.1.1' });
    expect(res.tokens.accessToken).toBe('a');
    expect(redis.del).toHaveBeenCalled();
  });
});
