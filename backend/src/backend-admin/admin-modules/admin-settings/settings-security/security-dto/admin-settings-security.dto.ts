// RESPONSIBILITY: DTOs for admin security policy & fraud alerts (Rule 37, Rule 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsArray, IsBoolean, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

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
  @IsString({ each: true })
  declare ipAllowlist?: string[];

  @ApiPropertyOptional({ type: [String], default: [], description: 'Alias for ipAllowlist' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare blockedIps?: string[];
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

export class AdminSettingsSecurityListQueryDto extends PaginationQueryDto {}
