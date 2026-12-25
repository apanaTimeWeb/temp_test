// RESPONSIBILITY: Validated DTO for holding or releasing a staff payroll entry (AD-U30-B16).
// FLOW: AdminStaffPayrollCommandController -> AdminStaffPayrollService -> AdminStaffPayrollUpdateStatusDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const ADMIN_PAYROLL_TOGGLE_STATUS_VALUES = ['ON_HOLD', 'PENDING'] as const;

export class AdminStaffPayrollUpdateStatusDto {
  @ApiProperty({ enum: ADMIN_PAYROLL_TOGGLE_STATUS_VALUES, example: 'ON_HOLD' })
  @IsIn(ADMIN_PAYROLL_TOGGLE_STATUS_VALUES)
  status!: 'ON_HOLD' | 'PENDING';

  @ApiPropertyOptional({ maxLength: 255, example: 'Pending attendance reconciliation' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(255)
  reason?: string;
}
