// RESPONSIBILITY: DTOs for admin security policy & fraud alerts (Rule 37, Rule 116).
// FLOW: AdminSettingsSecurityCommandController | AdminSettingsSecurityQueryController | AdminSettingsSecurityService -> AdminSettingsSecurityPolicyUpsertDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { ADMIN_SETTINGS_SECURITY_IP_OR_CIDR_RE } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminSettingsSecurityPolicyUpsertDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare mfaRequired?: boolean;

  @ApiPropertyOptional({ default: false, description: 'Alias for mfaRequired' })
  @IsOptional()
  @IsBoolean()
  declare twoFactorRequired?: boolean;

  @ApiPropertyOptional({ default: 60, minimum: 5, maximum: 1440 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(1440)
  declare sessionTimeoutMinutes?: number;

  @ApiPropertyOptional({ default: 5, minimum: 1, maximum: 50 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  declare maxFailedAttempts?: number;

  @ApiPropertyOptional({ type: [String], default: [] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  @Matches(ADMIN_SETTINGS_SECURITY_IP_OR_CIDR_RE, { each: true, message: 'Each ipAllowlist entry must be a valid IP or CIDR string' })
  declare ipAllowlist?: string[];
}

export class AdminSettingsSecurityPolicyResponseDto {
  @ApiProperty({ format: 'uuid' })
  declare id: string;

  @ApiProperty({ format: 'uuid' })
  declare libraryId: string;

  @ApiProperty()
  declare mfaRequired: boolean;

  @ApiProperty()
  declare sessionTimeoutMinutes: number;

  @ApiProperty()
  declare maxFailedAttempts: number;

  @ApiProperty({ type: [String] })
  declare ipAllowlist: string[];

  @ApiProperty({ format: 'date-time' })
  declare updatedAt: string;
}

export class AdminSettingsSecurityPolicyQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}

export class AdminSettingsSecurityListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}

export class AdminSettingsSecurityEventsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['all', 'password', 'account', '2fa', 'session'] })
  @IsOptional()
  @IsIn(['all', 'password', 'account', '2fa', 'session'])
  declare category?: 'all' | 'password' | 'account' | '2fa' | 'session';

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}

export class AdminSettingsSecurityUpdateUserStatusDto {
  @ApiProperty({ enum: ['ACTIVE', 'LOCKED'] })
  @IsIn(['ACTIVE', 'LOCKED'])
  declare status: 'ACTIVE' | 'LOCKED';

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  declare reason?: string;
}
