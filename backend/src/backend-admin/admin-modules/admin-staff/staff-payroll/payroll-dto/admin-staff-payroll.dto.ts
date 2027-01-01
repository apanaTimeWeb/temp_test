// RESPONSIBILITY: Validated DTOs with Swagger metadata for staff payroll generation & disbursal.
// FLOW: AdminStaffPayrollCommandController | AdminStaffPayrollQueryController | AdminStaffPayrollService -> AdminStaffPayrollAttendanceStatsDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_PAYROLL_PAYMENT_METHODS,
  ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';

export class AdminStaffPayrollAttendanceStatsDto {
  @ApiPropertyOptional({ example: 26, minimum: 0, maximum: 31 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(31)
  totalWorkingDays?: number;

  @ApiPropertyOptional({ example: 25, minimum: 0, maximum: 31 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(31)
  presentDays?: number;

  @ApiPropertyOptional({ example: 1, minimum: 0, maximum: 31 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(31)
  absentDays?: number;

  @ApiPropertyOptional({ example: 0, minimum: 0, maximum: 31 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(31)
  leavesTaken?: number;
}

export class AdminStaffPayrollCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ example: '2026-12', description: 'YYYY-MM payroll period' })
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  payrollMonth!: string;

  @ApiPropertyOptional({ example: '2500000', description: 'Canonical base salary in minor units before allowances (preferred; avoids double-counting)' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,18}$/)
  baseSalaryMinor?: string;

  @ApiProperty({ example: '2500000', description: 'Base/gross salary in minor units (legacy: treated as base before allowances unless baseSalaryMinor is supplied)' })
  @IsString()
  @Matches(/^\d{1,18}$/)
  grossAmountMinor!: string;

  @ApiPropertyOptional({ example: '200000' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,18}$/)
  allowancesMinor?: string;

  @ApiPropertyOptional({ example: '100000' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,18}$/)
  deductionsMinor?: string;

  @ApiPropertyOptional({ example: '0' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,18}$/)
  advanceSalaryDeductionMinor?: string;

  @ApiPropertyOptional({ example: ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY })
  @IsOptional()
  @IsString()
  @IsISO4217CurrencyCode()
  currency?: string;

  @ApiPropertyOptional({ type: AdminStaffPayrollAttendanceStatsDto, example: { totalWorkingDays: 26, presentDays: 25, absentDays: 1, leavesTaken: 0 } })
  @IsOptional()
  @ValidateNested()
  @Type(() => AdminStaffPayrollAttendanceStatsDto)
  attendanceStats?: AdminStaffPayrollAttendanceStatsDto;
}

export class AdminStaffPayrollDisburseDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  payrollId!: string;

  @ApiProperty({ enum: ADMIN_PAYROLL_PAYMENT_METHODS })
  @IsIn(ADMIN_PAYROLL_PAYMENT_METHODS)
  paymentMethod!: 'BANK_TRANSFER' | 'UPI' | 'CASH';

  @ApiPropertyOptional({ example: 'UTR20261207123456' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  transactionRef?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class AdminStaffPayrollListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional({ example: '2026-12' }) @IsOptional() @IsString() @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) payrollMonth?: string;
  @ApiPropertyOptional({ enum: ['PENDING', 'DISBURSED', 'ON_HOLD'] }) @IsOptional() @IsIn(['PENDING', 'DISBURSED', 'ON_HOLD']) status?: 'PENDING' | 'DISBURSED' | 'ON_HOLD';
  @ApiPropertyOptional({ maxLength: 100 }) @IsOptional() @IsString() @MaxLength(100) search?: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] }) @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
}

export class AdminStaffPayrollOptionsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
}
