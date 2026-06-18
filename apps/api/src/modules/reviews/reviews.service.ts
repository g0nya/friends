import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  // Only approved participants of a past event can review its organizer (once).
  async create(eventId: string, authorId: string, rating: number, comment?: string) {
    if (rating < 1 || rating > 5) throw new BadRequestException('Rating must be 1..5');
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found');
    if (event.organizerId === authorId) throw new ForbiddenException('Cannot review your own event');

    const participation = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId: authorId } },
    });
    if (!participation || participation.status !== 'APPROVED') {
      throw new ForbiddenException('Only approved participants can review');
    }
    if (event.startsAt > new Date()) {
      throw new BadRequestException('Cannot review an event that has not happened yet');
    }

    const review = await this.prisma.review.upsert({
      where: { eventId_authorId: { eventId, authorId } },
      create: { eventId, authorId, organizerId: event.organizerId, rating, comment },
      update: { rating, comment },
    });
    await this.notifications.create(event.organizerId, 'NEW_REVIEW', { eventId, reviewId: review.id });
    return review;
  }

  async listForOrganizer(organizerId: string) {
    return this.prisma.review.findMany({
      where: { organizerId },
      include: { author: { select: { id: true, displayName: true, avatarKey: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
