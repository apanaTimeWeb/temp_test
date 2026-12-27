// RESPONSIBILITY: Validated request DTO for updating admin profile settings (Rule 37, Rule 116).
// FLOW: AdminSettingsProfileCommandController | AdminSettingsProfileService -> AdminSettingsProfileUpdateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { ADMIN_SETTINGS_PROFILE_LOGO_URL_RE } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminSettingsProfileUpdateRequestDto {
  @ApiPropertyOptional({ example: 'Takshila Central Library', maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  declare libraryName?: string;

  @ApiPropertyOptional({ example: 'owner@takshila.org', maxLength: 255 })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  declare contactEmail?: string;

  @ApiPropertyOptional({ example: 'owner@takshila.org', maxLength: 255, description: 'Alias for contactEmail' })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  declare email?: string;

  @ApiPropertyOptional({ example: '+919876543210', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare contactPhone?: string;

  @ApiPropertyOptional({ example: '+919876543210', maxLength: 32, description: 'Alias for contactPhone' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare phone?: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare businessTimezone?: string;

  @ApiPropertyOptional({ example: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currencyCode?: string;

  @ApiPropertyOptional({ maxLength: 8 })
  @IsOptional()
  @IsString()
  @MaxLength(8)
  declare initials?: string;

  @ApiPropertyOptional({ maxLength: 512 })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  @Matches(ADMIN_SETTINGS_PROFILE_LOGO_URL_RE, { message: 'logoUrl must be an http(s) URL or relative path' })
  declare logoUrl?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  declare bio?: string;
}

export class AdminSettingsProfileChangePasswordDto {
  @ApiProperty({ minLength: 1 })
  @IsString()
  @MinLength(1)
  declare currentPassword: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/[A-Z]/, { message: 'New password must contain at least one uppercase letter' })
  @Matches(/[0-9]/, { message: 'New password must contain at least one number' })
  declare newPassword: string;

  @ApiProperty({ minLength: 1 })
  @IsString()
  @MinLength(1)
  declare confirmPassword: string;
}

export class AdminSettingsProfileQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}

export class AdminSettingsProfileUpdateAccountDto {
  @ApiProperty({ example: 'Aarav Verma', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare displayName: string;
}

export class AdminSettingsProfileUpdateRequestListQueryDto extends PaginationQueryDto {}
