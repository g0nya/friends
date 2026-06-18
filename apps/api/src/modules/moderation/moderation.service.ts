import { Injectable, NotFoundException } from '@nestjs/common';
import { ModerationActionType, ReportReason, ReportStatus, ReportTargetType } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async fileReport(
    reporterId: string,
    input: { targetType: ReportTargetType; targetId: string; reason: ReportReason; details?: string },
  ) {
    return this.prisma.report.create({
      data: {
        reporterId,
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
        details: input.details,
      },
    });
  }

  async listReports(status?: ReportStatus) {
    return this.prisma.report.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async resolveReport(reportId: string, moderatorId: string, dismiss: boolean) {
    const report = await this.prisma.report.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Report not found');

    const [updated] = await this.prisma.$transaction([
      this.prisma.report.update({
        where: { id: reportId },
        data: {
          status: dismiss ? 'DISMISSED' : 'RESOLVED',
          resolvedById: moderatorId,
          resolvedAt: new Date(),
        },
      }),
      this.prisma.moderationAction.create({
        data: {
          moderatorId,
          action: dismiss ? 'DISMISS_REPORT' : 'RESOLVE_REPORT',
          targetType: report.targetType,
          targetId: report.targetId,
        },
      }),
    ]);
    return updated;
  }

  async hideEvent(eventId: string, moderatorId: string, hide: boolean) {
    await this.prisma.event.update({ where: { id: eventId }, data: { hiddenByModerator: hide } });
    await this.logAction(moderatorId, hide ? 'HIDE_EVENT' : 'UNHIDE_EVENT', 'EVENT', eventId);
    return { ok: true };
  }

  async deleteMessage(messageId: string, moderatorId: string) {
    await this.prisma.chatMessage.update({ where: { id: messageId }, data: { deletedAt: new Date() } });
    await this.logAction(moderatorId, 'DELETE_MESSAGE', 'CHAT_MESSAGE', messageId);
    return { ok: true };
  }

  async setUserStatus(
    userId: string,
    moderatorId: string,
    status: 'ACTIVE' | 'SUSPENDED' | 'BANNED',
  ) {
    await this.prisma.user.update({ where: { id: userId }, data: { status } });
    const action: ModerationActionType =
      status === 'BANNED' ? 'BAN_USER' : status === 'ACTIVE' ? 'UNBAN_USER' : 'SUSPEND_USER';
    await this.logAction(moderatorId, action, 'USER', userId);
    return { ok: true };
  }

  private logAction(
    moderatorId: string,
    action: ModerationActionType,
    targetType: ReportTargetType,
    targetId: string,
  ) {
    return this.prisma.moderationAction.create({
      data: { moderatorId, action, targetType, targetId },
    });
  }
}
