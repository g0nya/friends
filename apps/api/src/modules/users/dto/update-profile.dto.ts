import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { LANGUAGES, Language } from '../../../common/enums';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 80)
  displayName?: string;

  @IsOptional()
  @IsString()
  @Length(2, 2)
  countryCode?: string;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  bio?: string;

  @IsOptional()
  @IsIn(LANGUAGES, { each: true })
  spokenLanguages?: Language[];

  @IsOptional()
  @IsString()
  avatarKey?: string; // S3 key from a completed, scanned upload
}
