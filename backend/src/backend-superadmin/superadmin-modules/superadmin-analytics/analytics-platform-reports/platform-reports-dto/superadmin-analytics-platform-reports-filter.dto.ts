// RESPONSIBILITY: Validated filter DTO for analytics-platform-reports queries and report runs (Rule 3, Rule 17, Rule 37, Rule 98).
// FLOW: HTTP Query/Body -> SuperadminValidationPipe -> SuperadminAnalyticsPlatformReportsFilterDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsISO8601, IsOptional, IsUUID } from 'class-validator';

/**
 * Filter DTO for superadmin platform analytics report queries.
 * Intent: Validate optional libraryId, ISO-8601 date range, and RAG projection format.
 * Edge Cases: Rejects unknown properties via SuperadminValidationPipe (forbidNonWhitelisted).
 * Side Effects: None.
 * AI Notes: Local WET DTO for analytics-platform-reports.
 */
export class SuperadminAnalyticsPlatformReportsFilterDto {
  @ApiPropertyOptional({ description: 'Optional UUIDv4 library tenant filter', format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 start timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 end timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Output format projection', enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
