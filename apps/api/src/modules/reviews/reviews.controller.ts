import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { ReviewsService } from './reviews.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/roles.decorator';
import { Audit } from '../../common/decorators/audit.decorator';

class CreateReviewDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  comment?: string;
}

@Controller({ version: '1' })
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post('events/:eventId/reviews')
  @UseGuards(JwtAuthGuard)
  @Audit('review.create')
  create(
    @Param('eventId') eventId: string,
    @CurrentUser('id') authorId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviews.create(eventId, authorId, dto.rating, dto.comment);
  }

  @Public()
  @Get('users/:organizerId/reviews')
  list(@Param('organizerId') organizerId: string) {
    return this.reviews.listForOrganizer(organizerId);
  }
}
