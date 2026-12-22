// RESPONSIBILITY: Validated request/query DTOs with Swagger metadata for finance auto-suspend.
// FLOW: controllers | service -> admin-finance-auto-suspend.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ADMIN_FINANCE_AUTO_SUSPEND_FORMAT_VALUES } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';

export class AdminFinanceAutoSuspendUpsertDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare enabled?: boolean;

  @ApiPropertyOptional({ default: 7, minimum: 0, maximum: 90 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(90)
  declare overdueGraceDays?: number;

  @ApiPropertyOptional({ default: 14, minimum: 1, maximum: 90 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(90)
  declare maxConsecutiveAbsentDays?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare releaseSeatOnSuspend?: boolean;

  @ApiPropertyOptional({ minimum: 1, maximum: 90 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(90)
  declare absenteeThresholdDays?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 90 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(90)
  declare feeOverdueThresholdDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  declare autoReleaseSeat?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  declare sendWhatsappWarning?: boolean;
}

export class AdminFinanceAutoSuspendListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_AUTO_SUSPEND_FORMAT_VALUES, example: 'rag' })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_AUTO_SUSPEND_FORMAT_VALUES)
  format?: (typeof ADMIN_FINANCE_AUTO_SUSPEND_FORMAT_VALUES)[number];
}
