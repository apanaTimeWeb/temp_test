// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG lockers & fines schemas.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_LOCKER_STATUSES,
  MANAGER_LOCKERS_LIMITS,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}

export class ManagerLockersListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: [...MANAGER_LOCKER_STATUSES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value))
  @IsOptional()
  @IsString()
  @IsIn([...MANAGER_LOCKER_STATUSES, 'ALL'])
  status?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';

  @ApiPropertyOptional({ maxLength: 100 })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class CreateManagerLockerDto {
  @ApiProperty({ maxLength: MANAGER_LOCKERS_LIMITS.LOCKER_CODE_MAX })
  @Transform(({ value }) => (typeof value === 'string' ? normalizeUpper(value) ?? '' : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_LOCKERS_LIMITS.LOCKER_CODE_MAX)
  lockerCode!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_LOCKERS_LIMITS.KEY_NUMBER_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_LOCKERS_LIMITS.KEY_NUMBER_MAX)
  keyNumber?: string;

  @ApiPropertyOptional({ enum: ['FREE', 'MAINTENANCE'] })
  @Transform(({ value }) => (value === undefined ? undefined : normalizeUpper(value)))
  @IsOptional()
  @IsIn(['FREE', 'MAINTENANCE'])
  status?: 'FREE' | 'MAINTENANCE';
}

export class AllotManagerLockerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_LOCKERS_LIMITS.KEY_NUMBER_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_LOCKERS_LIMITS.KEY_NUMBER_MAX)
  keyNumber?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  allottedByStaffId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_LOCKERS_LIMITS.MANAGER_NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_LOCKERS_LIMITS.MANAGER_NAME_MAX)
  allottedByManager?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}

export class ReportLostLockerKeyDto {
  @ApiProperty({ minimum: 0, maximum: MANAGER_LOCKERS_LIMITS.MAX_FINE_MINOR })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MANAGER_LOCKERS_LIMITS.MAX_FINE_MINOR)
  fineMinor!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  deductFromDeposit?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  vacateNow?: boolean;

  @ApiPropertyOptional({ maxLength: MANAGER_LOCKERS_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_LOCKERS_LIMITS.NOTES_MAX)
  notes?: string;
}
