import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/roles.decorator';
import { Audit } from '../../common/decorators/audit.decorator';

@Controller({ path: 'events', version: '1' })
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Public()
  @Get()
  search(@Query() query: QueryEventsDto) {
    return this.events.search(query);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Audit('event.create')
  create(@CurrentUser('id') userId: string, @Body() dto: CreateEventDto) {
    return this.events.create(userId, dto);
  }

  // Private events reachable by their secret slug
  @Public()
  @Get('invite/:slug')
  byInvite(@Param('slug') slug: string) {
    return this.events.findByInviteSlug(slug);
  }

  // Optional auth: anonymous sees public fields; involved users see address
  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: Request) {
    return this.events.findOne(id, (req.user as { id?: string } | undefined)?.id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @Audit('event.update')
  update(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() dto: UpdateEventDto) {
    return this.events.update(id, userId, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @Audit('event.delete')
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.events.remove(id, userId);
  }
}
