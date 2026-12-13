// RESPONSIBILITY: Request query/body filter DTO for analytics-usage-reports.
// FLOW: HTTP Query/Body -> SuperadminValidationPipe -> SuperadminAnalyticsUsageReportsFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsISO8601, IsOptional } from 'class-validator';

/**
 * Query and overview filter DTO for superadmin usage analytics reports.
 */
export class SuperadminAnalyticsUsageReportsFilterDto {
  @ApiPropertyOptional({
    description: 'Inclusive ISO-8601 UTC start date filter for audit log volume.',
    example: '2026-11-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Inclusive ISO-8601 UTC end date filter for audit log volume.',
    example: '2026-12-01T23:59:59.999Z',
  })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Optional response format selector (e.g. rag for markdown projection).',
    enum: ['json', 'rag'],
    example: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
