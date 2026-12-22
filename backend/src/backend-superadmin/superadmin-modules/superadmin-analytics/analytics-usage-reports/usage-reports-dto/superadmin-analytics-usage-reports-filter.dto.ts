// RESPONSIBILITY: Request query/body filter DTO for analytics-usage-reports (Rule 3, Rule 17, Rule 37, Rule 98).
// FLOW: HTTP Query/Body -> SuperadminValidationPipe -> SuperadminAnalyticsUsageReportsFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_DATE_RANGES,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_SORT_FIELDS,
  UUID_OR_ALL_REGEX,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';

import type { UsageAnalyticsDateRange } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

/**
 * Query and overview filter DTO for superadmin usage analytics reports.
 */
export class SuperadminAnalyticsUsageReportsFilterDto {
  @ApiPropertyOptional({ description: 'Optional UUIDv4 library tenant filter or ALL' })
  @IsOptional()
  @IsString()
  @Matches(UUID_OR_ALL_REGEX, { message: 'libraryId must be a valid UUIDv4 or ALL' })
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Optional branch filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ description: 'Optional plan filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  plan?: string;

  @ApiPropertyOptional({ description: 'Optional status filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;

  @ApiPropertyOptional({ description: 'Optional admin filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  adminId?: string;

  @ApiPropertyOptional({ description: 'Optional payment status filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  paymentStatus?: string;

  @ApiPropertyOptional({
    description: 'Preset date range selector (supports lowercase and uppercase presets)',
    enum: [...SUPERADMIN_ANALYTICS_USAGE_REPORTS_DATE_RANGES],
  })
  @IsOptional()
  @IsIn([...SUPERADMIN_ANALYTICS_USAGE_REPORTS_DATE_RANGES])
  dateRange?: UsageAnalyticsDateRange;

  @ApiPropertyOptional({ description: 'Search query by library name, code, branch name, owner name, or owner email' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  searchQuery?: string;

  @ApiPropertyOptional({ description: '1-based page number', default: SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ description: 'Page size (1..100)', default: SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.MAX_LIMIT)
  limit?: number = SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({
    description: 'Sort column',
    enum: [...SUPERADMIN_ANALYTICS_USAGE_REPORTS_SORT_FIELDS],
    default: 'apiCalls',
  })
  @IsOptional()
  @IsIn([...SUPERADMIN_ANALYTICS_USAGE_REPORTS_SORT_FIELDS])
  sortBy?: string = 'apiCalls';

  @ApiPropertyOptional({ description: 'Sort direction', enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 UTC start date filter', example: '2026-11-01T00:00:00.000Z' })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 UTC end date filter', example: '2026-12-01T23:59:59.999Z' })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Response format selector (rag for markdown)', enum: ['json', 'rag'], example: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
