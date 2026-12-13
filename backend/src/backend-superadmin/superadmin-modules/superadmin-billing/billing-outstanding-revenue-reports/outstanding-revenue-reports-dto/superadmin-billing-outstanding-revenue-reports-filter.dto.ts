// RESPONSIBILITY: Query filter DTO for billing-outstanding-revenue-reports.
// FLOW: HTTP GET -> SuperadminValidationPipe -> SuperadminBillingOutstandingRevenueReportsFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

/**
 * Query filter DTO for superadmin outstanding revenue reports.
 */
export class SuperadminBillingOutstandingRevenueReportsFilterDto {
  @ApiPropertyOptional({
    description: 'Filter outstanding invoices by aging bucket.',
    enum: ['0-7d', '8-30d', '31-60d', '60+d'],
    example: '8-30d',
  })
  @IsOptional()
  @IsIn(['0-7d', '8-30d', '31-60d', '60+d'])
  agingBucket?: '0-7d' | '8-30d' | '31-60d' | '60+d';

  @ApiPropertyOptional({
    description: 'Filter outstanding invoices by collection status.',
    enum: ['Overdue', 'Failed', 'Partially Paid'],
    example: 'Overdue',
  })
  @IsOptional()
  @IsIn(['Overdue', 'Failed', 'Partially Paid'])
  status?: 'Overdue' | 'Failed' | 'Partially Paid';

  @ApiPropertyOptional({
    description: 'Optional response format selector (e.g. rag for markdown projection).',
    enum: ['json', 'rag'],
    example: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
