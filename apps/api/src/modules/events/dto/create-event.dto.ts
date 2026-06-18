import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  MinDate,
  ValidateIf,
} from 'class-validator';
import {
  EVENT_CATEGORIES,
  EVENT_PRIVACY,
  EventCategory,
  EventPrivacy,
  LANGUAGES,
  Language,
} from '../../../common/enums';

export class CreateEventDto {
  @IsString()
  @Length(3, 140)
  title!: string;

  @IsString()
  @Length(10, 5000)
  description!: string;

  @IsEnum(EVENT_CATEGORIES as unknown as object)
  category!: EventCategory;

  @IsEnum(EVENT_PRIVACY as unknown as object)
  privacy!: EventPrivacy;

  @IsUUID()
  cityId!: string;

  @IsArray()
  @ArrayMaxSize(13)
  @IsEnum(LANGUAGES as unknown as object, { each: true })
  spokenLanguages!: Language[];

  @Type(() => Date)
  @MinDate(new Date(), { message: 'startsAt must be in the future' })
  startsAt!: Date;

  @IsOptional()
  @Type(() => Date)
  endsAt?: Date;

  // Exact address — stored but only revealed to APPROVED participants.
  @IsString()
  @Length(3, 300)
  addressExact!: string;

  @IsOptional()
  @IsString()
  @Length(2, 200)
  locationName?: string;

  @IsOptional()
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @IsLongitude()
  lng?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxParticipants?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  photoKeys?: string[]; // keys produced by media upload flow
}
