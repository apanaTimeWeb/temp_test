// RESPONSIBILITY: Validated DTOs with canonical password policy and TOTP verification for manager security settings.
// FLOW: HTTP controllers -> ValidationPipe -> manager-settings-security.dto.ts -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { MANAGER_PASSWORD_POLICY_RE } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';

export class ManagerSettingsSecurityQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ minimum: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  sessionPage?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 100 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  sessionLimit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class UpdateManagerSecurityPolicyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  mfaRequired?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ minimum: 5, maximum: 1440 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(1440)
  sessionTimeoutMinutes?: number;
}

export class VerifyManagerMfaDto {
  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'TOTP verification code must be exactly 6 digits' })
  totpCode!: string;
}

export class DisableManagerMfaDto {
  @ApiPropertyOptional({ example: '123456' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'TOTP verification code must be exactly 6 digits' })
  totpCode?: string;
}

export class ChangeManagerPasswordDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  currentPassword!: string;

  @ApiProperty({ minLength: 12, maxLength: 128 })
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  @Matches(MANAGER_PASSWORD_POLICY_RE, {
    message: 'New password must include uppercase, lowercase, number, and special character',
  })
  newPassword!: string;

  @ApiProperty({ minLength: 12, maxLength: 128 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  confirmPassword!: string;
}
