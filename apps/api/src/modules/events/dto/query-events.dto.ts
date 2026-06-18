import { Type } from 'class-transformer';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { EVENT_CATEGORIES, EventCategory, LANGUAGES, Language } from '../../../common/enums';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QueryEventsDto extends PaginationDto {
  @IsOptional()
  @IsString()
  q?: string; // free-text search (title/description via pg_trgm)

  @IsOptional()
  @IsUUID()
  cityId?: string;

  @IsOptional()
  @IsEnum(EVENT_CATEGORIES as unknown as object)
  category?: EventCategory;

  @IsOptional()
  @IsEnum(LANGUAGES as unknown as object)
  language?: Language;

  @IsOptional()
  @Type(() => Date)
  from?: Date;

  @IsOptional()
  @Type(() => Date)
  to?: Date;
}
