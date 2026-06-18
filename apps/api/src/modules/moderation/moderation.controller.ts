import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { ReportReason, ReportStatus, ReportTargetType } from '@prisma/client';
import { ModerationService } from './moderation.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Audit } from '../../common/decorators/audit.decorator';

class CreateReportDto {
  @IsEnum(ReportTargetType)
  targetType!: ReportTargetType;

  @IsUUID()
  targetId!: string;

  @IsEnum(ReportReason)
  reason!: ReportReason;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  details?: string;
}

@Controller({ path: 'moderation', version: '1' })
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  // Any authenticated user can file a report.
  @Post('reports')
  @UseGuards(JwtAuthGuard)
  @Audit('moderation.report')
  report(@CurrentUser('id') reporterId: string, @Body() dto: CreateReportDto) {
    return this.moderation.fileReport(reporterId, dto);
  }

  // The rest require MODERATOR/ADMIN.
  @Get('reports')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('MODERATOR', 'ADMIN')
  list(@Query('status') status?: ReportStatus) {
    return this.moderation.listReports(status);
  }

  @Post('reports/:id/resolve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('MODERATOR', 'ADMIN')
  @Audit('moderation.resolve')
  resolve(@Param('id') id: string, @CurrentUser('id') modId: string) {
    return this.moderation.resolveReport(id, modId, false);
  }

  @Post('reports/:id/dismiss')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('MODERATOR', 'ADMIN')
  dismiss(@Param('id') id: string, @CurrentUser('id') modId: string) {
    return this.moderation.resolveReport(id, modId, true);
  }

  @Post('events/:id/hide')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('MODERATOR', 'ADMIN')
  @Audit('moderation.hide_event')
  hide(@Param('id') id: string, @CurrentUser('id') modId: string) {
    return this.moderation.hideEvent(id, modId, true);
  }

  @Post('messages/:id/delete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('MODERATOR', 'ADMIN')
  deleteMessage(@Param('id') id: string, @CurrentUser('id') modId: string) {
    return this.moderation.deleteMessage(id, modId);
  }
}
