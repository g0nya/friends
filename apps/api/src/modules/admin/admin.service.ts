import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async stats() {
    const [users, events, openReports, messages] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.event.count({ where: { deletedAt: null } }),
      this.prisma.report.count({ where: { status: 'OPEN' } }),
      this.prisma.chatMessage.count(),
    ]);
    return { users, events, openReports, messages };
  }

  async listUsers(pagination: PaginationDto, q?: string) {
    const where = q
      ? { OR: [{ email: { contains: q, mode: 'insensitive' as const } }, { displayName: { contains: q, mode: 'insensitive' as const } }] }
      : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: { id: true, email: true, displayName: true, role: true, status: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page: pagination.page, pageSize: pagination.pageSize };
  }

  async auditLog(pagination: PaginationDto, action?: string) {
    const where = action ? { action } : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.pageSize,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { items, total, page: pagination.page, pageSize: pagination.pageSize };
  }

  async moderationLog(pagination: PaginationDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.moderationAction.findMany({
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.pageSize,
      }),
      this.prisma.moderationAction.count(),
    ]);
    return { items, total, page: pagination.page, pageSize: pagination.pageSize };
  }
}
