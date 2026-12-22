// RESPONSIBILITY: Validated verification/approval/discrepancy DTO for daily settlements (Rule 3, Rule 37, Rule 116).
// FLOW: AdminAccountingDailySettlementCommandController -> AdminAccountingDailySettlementVerifyDto -> Service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  ADMIN_ACCOUNTING_SETTLEMENT_RESOLUTIONS,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';

export class AdminAccountingDailySettlementVerifyDto {
  @ApiPropertyOptional({ enum: ['APPROVED', 'DISCREPANCY_FLAGGED'] })
  @IsOptional()
  @IsIn(['APPROVED', 'DISCREPANCY_FLAGGED'])
  declare status?: 'APPROVED' | 'DISCREPANCY_FLAGGED';

  @ApiPropertyOptional({ enum: ADMIN_ACCOUNTING_SETTLEMENT_RESOLUTIONS })
  @IsOptional()
  @IsIn(ADMIN_ACCOUNTING_SETTLEMENT_RESOLUTIONS)
  declare resolutionAction?: 'DEDUCT_SALARY' | 'CARRY_FORWARD' | 'IMMEDIATE_DEPOSIT' | 'WRITE_OFF';

  /** Accepted for payload compatibility only; ignored in favor of verified JWT actorId. */
  @ApiPropertyOptional({ maxLength: 120, deprecated: true })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare approvedBy?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare verifiedCashAmount?: number;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare discrepancyReason?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  declare adminNotes?: string;
}
