import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { IsInt, IsString, Min } from 'class-validator';
import { Throttle } from '@nestjs/throttler';
import { MediaService } from './media.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

class UploadUrlDto {
  @IsString()
  contentType!: string;

  @IsInt()
  @Min(1)
  sizeBytes!: number;
}

class ConfirmDto {
  @IsString()
  key!: string;

  @IsString()
  contentType!: string;
}

@Controller({ path: 'media', version: '1' })
@UseGuards(JwtAuthGuard)
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('upload-url')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  createUploadUrl(@Body() dto: UploadUrlDto) {
    return this.media.createUploadUrl(dto.contentType, dto.sizeBytes);
  }

  @Post('confirm')
  confirm(@Body() dto: ConfirmDto) {
    return this.media.confirmUpload(dto.key, dto.contentType);
  }
}
