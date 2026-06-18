import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { STORAGE_PORT, StoragePort } from '../../infra/storage/storage.port';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { EventAccess, ViewerStatus } from './events.access';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PORT) private readonly storage: StoragePort,
  ) {}

  async create(organizerId: string, dto: CreateEventDto) {
    if (dto.endsAt && dto.endsAt <= dto.startsAt) {
      throw new ForbiddenException('endsAt must be after startsAt');
    }
    const event = await this.prisma.event.create({
      data: {
        organizerId,
        cityId: dto.cityId,
        title: dto.title,
        description: dto.description,
        category: dto.category,
        privacy: dto.privacy,
        status: 'PUBLISHED',
        spokenLanguages: dto.spokenLanguages,
        startsAt: dto.startsAt,
        endsAt: dto.endsAt,
        addressExact: dto.addressExact,
        locationName: dto.locationName,
        lat: dto.lat,
        lng: dto.lng,
        maxParticipants: dto.maxParticipants,
        inviteSlug: dto.privacy === 'PRIVATE' ? randomBytes(12).toString('base64url') : null,
        // organizer is implicitly an APPROVED participant with ORGANIZER role
        participants: {
          create: { userId: organizerId, role: 'ORGANIZER', status: 'APPROVED' },
        },
        photos: dto.photoKeys?.length
          ? {
              create: dto.photoKeys.map((key, i) => ({
                storageKey: key,
                mimeType: 'image/jpeg',
                sizeBytes: 0,
                scanStatus: 'CLEAN',
                position: i,
              })),
            }
          : undefined,
      },
    });
    return this.findOne(event.id, organizerId);
  }

  async search(query: QueryEventsDto) {
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      hiddenByModerator: false,
      status: 'PUBLISHED',
      privacy: { in: ['PUBLIC', 'REQUEST_ACCESS'] }, // PRIVATE never appears in search
      ...(query.cityId ? { cityId: query.cityId } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.language ? { spokenLanguages: { has: query.language } } : {}),
      ...(query.from || query.to
        ? { startsAt: { ...(query.from ? { gte: query.from } : {}), ...(query.to ? { lte: query.to } : {}) } }
        : { startsAt: { gte: new Date() } }),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: { startsAt: 'asc' },
        skip: query.skip,
        take: query.pageSize,
        include: {
          city: true,
          organizer: { select: { id: true, displayName: true, avatarKey: true } },
          photos: { orderBy: { position: 'asc' }, take: 1 },
          _count: { select: { participants: { where: { status: 'APPROVED' } } } },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      items: rows.map((e) => this.toListItem(e)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async findOne(id: string, viewerId?: string) {
    const event = await this.prisma.event.findFirst({
      where: { id, deletedAt: null },
      include: {
        city: true,
        organizer: { select: { id: true, displayName: true, avatarKey: true } },
        photos: { orderBy: { position: 'asc' } },
        _count: { select: { participants: { where: { status: 'APPROVED' } } } },
      },
    });
    if (!event) throw new NotFoundException('Event not found');

    const viewer = await this.resolveViewerStatus(event.id, event.organizerId, viewerId);

    // PRIVATE events are hidden unless the viewer is involved.
    if (event.privacy === 'PRIVATE' && viewer === null) {
      throw new NotFoundException('Event not found');
    }

    const canSeeAddress = EventAccess.canSeeExactAddress(viewer);
    return {
      ...this.toListItem(event),
      description: event.description,
      endsAt: event.endsAt,
      lat: canSeeAddress ? event.lat : null,
      lng: canSeeAddress ? event.lng : null,
      addressExact: canSeeAddress ? event.addressExact : null, // hidden otherwise
      viewerStatus: viewer,
      photos: event.photos.map((p) => ({ id: p.id, url: this.storage.publicUrl(p.storageKey) })),
    };
  }

  async findByInviteSlug(slug: string) {
    const event = await this.prisma.event.findUnique({ where: { inviteSlug: slug } });
    if (!event || event.deletedAt) throw new NotFoundException('Invite not found');
    return this.findOne(event.id);
  }

  async update(id: string, userId: string, dto: UpdateEventDto) {
    await this.assertOrganizer(id, userId);
    await this.prisma.event.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        privacy: dto.privacy,
        cityId: dto.cityId,
        spokenLanguages: dto.spokenLanguages,
        startsAt: dto.startsAt,
        endsAt: dto.endsAt,
        addressExact: dto.addressExact,
        locationName: dto.locationName,
        lat: dto.lat,
        lng: dto.lng,
        maxParticipants: dto.maxParticipants,
      },
    });
    return this.findOne(id, userId);
  }

  async remove(id: string, userId: string) {
    await this.assertOrganizer(id, userId);
    await this.prisma.event.update({ where: { id }, data: { deletedAt: new Date(), status: 'CANCELLED' } });
    return { ok: true };
  }

  // ---- helpers ----

  private async assertOrganizer(eventId: string, userId: string): Promise<void> {
    const e = await this.prisma.event.findUnique({ where: { id: eventId }, select: { organizerId: true } });
    if (!e) throw new NotFoundException('Event not found');
    if (e.organizerId !== userId) throw new ForbiddenException('Not the organizer');
  }

  private async resolveViewerStatus(
    eventId: string,
    organizerId: string,
    viewerId?: string,
  ): Promise<ViewerStatus> {
    if (!viewerId) return null;
    if (organizerId === viewerId) return 'ORGANIZER';
    const p = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId: viewerId } },
      select: { status: true },
    });
    return p?.status ?? null;
  }

  private toListItem(e: {
    id: string;
    title: string;
    category: string;
    privacy: string;
    startsAt: Date;
    locationName: string | null;
    spokenLanguages: string[];
    maxParticipants: number | null;
    city: { name: string };
    organizer: { id: string; displayName: string; avatarKey: string | null };
    photos: { storageKey: string }[];
    _count: { participants: number };
  }) {
    return {
      id: e.id,
      title: e.title,
      category: e.category,
      privacy: e.privacy,
      startsAt: e.startsAt,
      cityName: e.city.name,
      locationName: e.locationName,
      spokenLanguages: e.spokenLanguages,
      coverUrl: e.photos[0] ? this.storage.publicUrl(e.photos[0].storageKey) : null,
      participantCount: e._count.participants,
      maxParticipants: e.maxParticipants,
      organizer: {
        id: e.organizer.id,
        displayName: e.organizer.displayName,
        avatarUrl: e.organizer.avatarKey ? this.storage.publicUrl(e.organizer.avatarKey) : null,
      },
    };
  }
}
