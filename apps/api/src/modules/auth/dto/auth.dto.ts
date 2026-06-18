import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { LANGUAGES, Language } from '../../../common/enums';

const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,128}$/;

export class RegisterDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @Matches(STRONG_PASSWORD, {
    message: 'Password must be 10-128 chars with upper, lower and a digit',
  })
  password!: string;

  @IsString()
  @Length(2, 80)
  displayName!: string;

  @IsOptional()
  @IsString()
  @Length(2, 2)
  countryCode?: string;

  @IsOptional()
  @IsIn(LANGUAGES, { each: true })
  spokenLanguages?: Language[];

  // CAPTCHA token (Cloudflare Turnstile). Required when TURNSTILE_ENABLED=true.
  @IsOptional()
  @IsString()
  captchaToken?: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;

  @IsOptional()
  @IsString()
  captchaToken?: string;
}

export class ForgotPasswordDto {
  @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @IsString()
  token!: string;

  @Matches(STRONG_PASSWORD, { message: 'Weak password' })
  password!: string;
}

export class VerifyEmailDto {
  @IsString()
  token!: string;
}
