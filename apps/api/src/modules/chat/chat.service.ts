import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { EventAccess, ViewerStatus } from '../events/events.access';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  /** Returns the viewer's relationship to the event, or throws if no access. */
  async assertChatAccess(eventId: string, userId: string): Promise<ViewerStatus> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { organizerId: true },
    });
    if (!event) throw new NotFoundException('Event not found');

    if (event.organizerId === userId) return 'ORGANIZER';
    const p = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId } },
      select: { status: true },
    });
    const status: ViewerStatus = p?.status ?? null;
    if (!EventAccess.canAccessChat(status)) {
      throw new ForbiddenException('Chat is for approved participants only');
    }
    return status;
  }

  async history(eventId: string, userId: string, beforeId?: string, take = 50) {
    await this.assertChatAccess(eventId, userId);
    return this.prisma.chatMessage.findMany({
      where: { eventId, deletedAt: null, ...(beforeId ? { id: { lt: beforeId } } : {}) },
      include: { sender: { select: { id: true, displayName: true, avatarKey: true } } },
      orderBy: { createdAt: 'desc' },
      take: Math.min(take, 100),
    });
  }

  async post(eventId: string, senderId: string, body: string) {
    await this.assertChatAccess(eventId, senderId);
    return this.prisma.chatMessage.create({
      data: { eventId, senderId, body: body.slice(0, 2000) },
      include: { sender: { select: { id: true, displayName: true, avatarKey: true } } },
    });
  }
}
