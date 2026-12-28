// RESPONSIBILITY: Validated request DTO for self-signup onboarding DRAFT library creation (SEC-10, Rule 37, Rule 116).
// FLOW: POST /auth/onboarding/library -> ValidationPipe -> PublicAuthOnboardingLibraryRequestDto -> PublicAuthAccountRegistrationService

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

const trimValue = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class PublicAuthOnboardingLibraryRequestDto {
  @ApiProperty({ example: 'Takshila Study Hub', description: 'Display name for the new DRAFT library.' })
  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  declare name: string;

  @ApiProperty({ example: 'Varanasi', description: 'City where the library operates.' })
  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(80)
  declare city: string;

  @ApiPropertyOptional({ example: 'Uttar Pradesh', description: 'Optional state/region.' })
  @Transform(trimValue)
  @IsOptional()
  @IsString()
  @MaxLength(80)
  state?: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata', description: 'Optional IANA timezone (defaults to Asia/Kolkata).' })
  @Transform(trimValue)
  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;
}
