// RESPONSIBILITY: Validated query DTO for accounting-financial-ledger journal listing (Rule 3, Rule 17, Rule 37, Rule 94).
// FLOW: HTTP Query -> SuperadminValidationPipe -> SuperadminAccountingFinancialLedgerQueryDto -> SuperadminAccountingFinancialLedgerQueryController

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

import { SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-constants/superadmin-accounting-financial-ledger-constants.js';

/**
 * Query parameters DTO for listing platform financial ledger journals.
 * Intent: Enforce strict UUID, pagination, and projection format validation at the HTTP edge.
 * Edge Cases: Rejects non-UUID libraryId, out-of-range page/limit, and unknown query keys.
 * Side Effects: None.
 * AI Notes: Local WET DTO for accounting-financial-ledger only.
 */
export class SuperadminAccountingFinancialLedgerQueryDto {
  @ApiPropertyOptional({ description: 'Optional UUIDv4 library tenant filter', format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  libraryId?: string;

  @ApiPropertyOptional({ description: '1-indexed page number', default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ description: 'Page size (1..100)', default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_LIMITS.MAX_LIMIT)
  limit?: number = SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Output format projection', enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
