import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { IsIn } from 'class-validator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AdminService } from './admin.service';
import { ModerationService } from '../moderation/moderation.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Audit } from '../../common/decorators/audit.decorator';

class SetStatusDto {
  @IsIn(['ACTIVE', 'SUSPENDED', 'BANNED'])
  status!: 'ACTIVE' | 'SUSPENDED' | 'BANNED';
}

@Controller({ path: 'admin', version: '1' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'MODERATOR')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly moderation: ModerationService,
  ) {}

  @Get('stats')
  @Roles('ADMIN')
  stats() {
    return this.admin.stats();
  }

  @Get('users')
  users(@Query() pagination: PaginationDto, @Query('q') q?: string) {
    return this.admin.listUsers(pagination, q);
  }

  @Patch('users/:id/status')
  @Audit('admin.set_user_status')
  setUserStatus(
    @Param('id') id: string,
    @CurrentUser('id') modId: string,
    @Body() dto: SetStatusDto,
  ) {
    return this.moderation.setUserStatus(id, modId, dto.status);
  }

  // Activity log / audit trail
  @Get('audit')
  audit(@Query() pagination: PaginationDto, @Query('action') action?: string) {
    return this.admin.auditLog(pagination, action);
  }

  @Get('moderation-log')
  moderationLog(@Query() pagination: PaginationDto) {
    return this.admin.moderationLog(pagination);
  }
}
