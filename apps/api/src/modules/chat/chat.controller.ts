import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller({ path: 'events/:eventId/chat', version: '1' })
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  history(
    @Param('eventId') eventId: string,
    @CurrentUser('id') userId: string,
    @Query('before') before?: string,
  ) {
    return this.chat.history(eventId, userId, before);
  }
}
