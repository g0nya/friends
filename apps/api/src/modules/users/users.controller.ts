import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Audit } from '../../common/decorators/audit.decorator';

@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@CurrentUser('id') id: string) {
    return this.users.getOwnProfile(id);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @Audit('user.update_profile')
  updateMe(@CurrentUser('id') id: string, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(id, dto);
  }

  // Public profile: avatar, name, country, languages, bio, history + created events
  @Get(':id')
  getPublic(@Param('id') id: string) {
    return this.users.getPublicProfile(id);
  }

  @Post(':id/block')
  @UseGuards(JwtAuthGuard)
  @Audit('user.block')
  block(@CurrentUser('id') me: string, @Param('id') target: string) {
    return this.users.block(me, target);
  }

  @Delete(':id/block')
  @UseGuards(JwtAuthGuard)
  unblock(@CurrentUser('id') me: string, @Param('id') target: string) {
    return this.users.unblock(me, target);
  }
}
