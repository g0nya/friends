import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { STORAGE_PORT, StoragePort } from '../../infra/storage/storage.port';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PORT) private readonly storage: StoragePort,
  ) {}

  private avatarUrl(key: string | null): string | null {
    return key ? this.storage.publicUrl(key) : null;
  }

  async getOwnProfile(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        displayName: true,
        avatarKey: true,
        countryCode: true,
        bio: true,
        spokenLanguages: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    const { avatarKey, ...rest } = user;
    return { ...rest, avatarUrl: this.avatarUrl(avatarKey) };
  }

  async updateProfile(id: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        displayName: dto.displayName,
        countryCode: dto.countryCode?.toUpperCase(),
        bio: dto.bio,
        spokenLanguages: dto.spokenLanguages,
        avatarKey: dto.avatarKey,
      },
      select: { id: true, displayName: true, avatarKey: true, countryCode: true, bio: true, spokenLanguages: true },
    });
    return { ...user, avatarUrl: this.avatarUrl(user.avatarKey) };
  }

  async getPublicProfile(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, status: 'ACTIVE', deletedAt: null },
      select: {
        id: true,
        displayName: true,
        avatarKey: true,
        countryCode: true,
        bio: true,
        spokenLanguages: true,
        createdAt: true,
        organizedEvents: {
          where: { status: 'PUBLISHED', privacy: 'PUBLIC', deletedAt: null },
          select: { id: true, title: true, startsAt: true, category: true },
          orderBy: { startsAt: 'desc' },
          take: 20,
        },
        participations: {
          where: { status: 'APPROVED', event: { privacy: 'PUBLIC' } },
          select: { event: { select: { id: true, title: true, startsAt: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        reviewsReceived: { select: { rating: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const ratings = user.reviewsReceived.map((r) => r.rating);
    const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;

    return {
      id: user.id,
      displayName: user.displayName,
      avatarUrl: this.avatarUrl(user.avatarKey),
      countryCode: user.countryCode,
      bio: user.bio,
      spokenLanguages: user.spokenLanguages,
      createdAt: user.createdAt,
      createdEvents: user.organizedEvents,
      participationHistory: user.participations.map((p) => p.event),
      rating: { average: avgRating, count: ratings.length },
    };
  }

  async block(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) throw new ConflictException('Cannot block yourself');
    await this.prisma.userBlock.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      create: { blockerId, blockedId },
      update: {},
    });
    return { ok: true };
  }

  async unblock(blockerId: string, blockedId: string) {
    await this.prisma.userBlock
      .delete({ where: { blockerId_blockedId: { blockerId, blockedId } } })
      .catch(() => undefined);
    return { ok: true };
  }
}
