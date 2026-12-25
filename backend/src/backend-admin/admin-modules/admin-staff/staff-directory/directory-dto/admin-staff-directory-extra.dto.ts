// RESPONSIBILITY: Validated update, query, and password reset DTOs for staff directory.
// FLOW: controllers -> service -> admin-staff-directory-extra.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ADMIN_STAFF_STATUS_VALUES } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import { AdminStaffBankDetailsDto } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-bank-details.dto.js';

import type { AdminStaffAccountStatus } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

export class AdminStaffDirectoryUpdateDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  roleLabel?: string;

  @ApiPropertyOptional({ enum: ADMIN_STAFF_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_STAFF_STATUS_VALUES)
  status?: AdminStaffAccountStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,18}$/)
  baseSalaryMinor?: string;

  @ApiPropertyOptional({ type: () => AdminStaffBankDetailsDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AdminStaffBankDetailsDto)
  bankDetails?: AdminStaffBankDetailsDto;

  @ApiPropertyOptional({ minimum: 0, description: 'Expected current revision for optimistic locking (409 on mismatch)' })
  @IsOptional() @IsInt() @Min(0)
  expectedRevision?: number;
}

export class AdminStaffDirectoryListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_STAFF_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_STAFF_STATUS_VALUES)
  status?: AdminStaffAccountStatus;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  roleLabel?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class AdminStaffDirectoryAuditQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  staffId?: string;
}

export class AdminStaffDirectoryResetPasswordDto {
  @ApiPropertyOptional({ enum: ['auto', 'manual'], default: 'auto' })
  @IsOptional()
  @IsIn(['auto', 'manual'])
  mode?: 'auto' | 'manual';

  @ApiPropertyOptional({ minLength: 8, maxLength: 128 })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  requirePasswordChange?: boolean;
}

export class AdminStaffDirectoryResetPasswordResultDto {
  @ApiProperty({ format: 'uuid' })
  declare staffId: string;

  @ApiProperty({ example: 'Paan Manager' })
  declare name: string;

  @ApiProperty({ example: 'paan.mgr' })
  declare username: string;

  @ApiProperty({ example: 'manager@paan.com' })
  declare email: string;

  @ApiProperty({ description: 'One-time issued password (never stored in plaintext)' })
  declare temporaryPassword: string;

  @ApiProperty({ example: true })
  declare mustChangePassword: boolean;
}
