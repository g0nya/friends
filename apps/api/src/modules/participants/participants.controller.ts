import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsOptional, IsString, Length } from 'class-validator';
import { ParticipantsService } from './participants.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/roles.decorator';
import { Audit } from '../../common/decorators/audit.decorator';

class JoinDto {
  @IsOptional()
  @IsString()
  @Length(0, 500)
  message?: string;

  @IsOptional()
  @IsString()
  inviteToken?: string;
}

@Controller({ path: 'events/:eventId/participants', version: '1' })
export class ParticipantsController {
  constructor(private readonly participants: ParticipantsService) {}

  @Public()
  @Get()
  list(@Param('eventId') eventId: string) {
    return this.participants.listParticipants(eventId);
  }

  @Post('join')
  @UseGuards(JwtAuthGuard)
  @Audit('participant.join')
  join(@Param('eventId') eventId: string, @CurrentUser('id') userId: string, @Body() dto: JoinDto) {
    return this.participants.join(eventId, userId, dto.message, dto.inviteToken);
  }

  @Delete('leave')
  @UseGuards(JwtAuthGuard)
  leave(@Param('eventId') eventId: string, @CurrentUser('id') userId: string) {
    return this.participants.leave(eventId, userId);
  }

  @Get('requests')
  @UseGuards(JwtAuthGuard)
  requests(@Param('eventId') eventId: string, @CurrentUser('id') organizerId: string) {
    return this.participants.listRequests(eventId, organizerId);
  }

  @Post(':userId/approve')
  @UseGuards(JwtAuthGuard)
  @Audit('participant.approve')
  approve(
    @Param('eventId') eventId: string,
    @Param('userId') userId: string,
    @CurrentUser('id') organizerId: string,
  ) {
    return this.participants.decide(eventId, userId, organizerId, true);
  }

  @Post(':userId/reject')
  @UseGuards(JwtAuthGuard)
  @Audit('participant.reject')
  reject(
    @Param('eventId') eventId: string,
    @Param('userId') userId: string,
    @CurrentUser('id') organizerId: string,
  ) {
    return this.participants.decide(eventId, userId, organizerId, false);
  }

  @Delete(':userId')
  @UseGuards(JwtAuthGuard)
  removeParticipant(
    @Param('eventId') eventId: string,
    @Param('userId') userId: string,
    @CurrentUser('id') organizerId: string,
  ) {
    return this.participants.remove(eventId, userId, organizerId);
  }
}
