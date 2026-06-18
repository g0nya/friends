import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { EventAccess } from '../events/events.access';

@Injectable()
export class ParticipantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async join(eventId: string, userId: string, message?: string, inviteToken?: string) {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null, status: 'PUBLISHED' },
    });
    if (!event) throw new NotFoundException('Event not found');

    // PRIVATE events require a valid invite token / slug.
    if (event.privacy === 'PRIVATE') {
      const validSlug = inviteToken && inviteToken === event.inviteSlug;
      const invite = inviteToken
        ? await this.prisma.eventInvite.findFirst({
            where: { eventId, token: inviteToken, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          })
        : null;
      if (!validSlug && !invite) throw new ForbiddenException('Invite required');
    }

    const existing = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (existing && ['APPROVED', 'PENDING', 'INVITED'].includes(existing.status)) {
      throw new ConflictException('Already joined or pending');
    }

    const targetStatus = EventAccess.joinResultStatus(event.privacy);

    if (targetStatus === 'APPROVED') {
      await this.assertCapacity(eventId, event.maxParticipants);
    }

    const participant = await this.prisma.eventParticipant.upsert({
      where: { eventId_userId: { eventId, userId } },
      create: { eventId, userId, status: targetStatus, message },
      update: { status: targetStatus, message, decidedAt: null },
    });

    if (targetStatus === 'PENDING') {
      await this.notifications.create(event.organizerId, 'JOIN_REQUEST', { eventId, userId });
    }
    return participant;
  }

  async leave(eventId: string, userId: string) {
    await this.prisma.eventParticipant.updateMany({
      where: { eventId, userId, status: { in: ['APPROVED', 'PENDING', 'INVITED'] } },
      data: { status: 'CANCELLED' },
    });
    return { ok: true };
  }

  async listRequests(eventId: string, organizerId: string) {
    await this.assertOrganizer(eventId, organizerId);
    return this.prisma.eventParticipant.findMany({
      where: { eventId, status: 'PENDING' },
      include: { user: { select: { id: true, displayName: true, avatarKey: true, countryCode: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async decide(eventId: string, participantUserId: string, organizerId: string, approve: boolean) {
    const event = await this.assertOrganizer(eventId, organizerId);
    const p = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId: participantUserId } },
    });
    if (!p || p.status !== 'PENDING') throw new BadRequestException('No pending request');

    if (approve) await this.assertCapacity(eventId, event.maxParticipants);

    const updated = await this.prisma.eventParticipant.update({
      where: { eventId_userId: { eventId, userId: participantUserId } },
      data: { status: approve ? 'APPROVED' : 'REJECTED', decidedAt: new Date() },
    });
    await this.notifications.create(
      participantUserId,
      approve ? 'REQUEST_APPROVED' : 'REQUEST_REJECTED',
      { eventId },
    );
    return updated;
  }

  async remove(eventId: string, participantUserId: string, organizerId: string) {
    await this.assertOrganizer(eventId, organizerId);
    await this.prisma.eventParticipant.updateMany({
      where: { eventId, userId: participantUserId, role: { not: 'ORGANIZER' } },
      data: { status: 'REMOVED' },
    });
    return { ok: true };
  }

  async listParticipants(eventId: string) {
    return this.prisma.eventParticipant.findMany({
      where: { eventId, status: 'APPROVED' },
      include: { user: { select: { id: true, displayName: true, avatarKey: true, countryCode: true } } },
    });
  }

  // ---- helpers ----
  private async assertOrganizer(eventId: string, userId: string) {
    const e = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!e) throw new NotFoundException('Event not found');
    if (e.organizerId !== userId) throw new ForbiddenException('Not the organizer');
    return e;
  }

  private async assertCapacity(eventId: string, max: number | null): Promise<void> {
    if (max == null) return;
    const count = await this.prisma.eventParticipant.count({
      where: { eventId, status: 'APPROVED' },
    });
    if (count >= max) throw new ConflictException('Event is full');
  }
}
