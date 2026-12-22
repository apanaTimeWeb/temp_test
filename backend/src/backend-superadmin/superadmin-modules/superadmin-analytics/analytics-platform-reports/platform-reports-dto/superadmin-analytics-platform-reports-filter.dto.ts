// RESPONSIBILITY: Validated filter DTO for analytics-platform-reports queries and report runs (Rule 3, Rule 17, Rule 37, Rule 98).
// FLOW: HTTP Query/Body -> SuperadminValidationPipe -> SuperadminAnalyticsPlatformReportsFilterDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_DATE_RANGES,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_OUTPUT_FORMATS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUS_FILTERS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_FIELDS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_ORDERS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_STATUS_FILTERS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';

import type {
  PlatformDateRange,
  PlatformSortOrder,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

const UUID_OR_ALL_REGEX = /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

/**
 * Filter DTO for superadmin platform analytics report queries.
 * AI Notes: Local WET DTO; enforces allowlists and bounds matching frontend filter controls.
 */
export class SuperadminAnalyticsPlatformReportsFilterDto {
  @ApiPropertyOptional({ description: 'Optional UUIDv4 library tenant filter or ALL' })
  @IsOptional()
  @IsString()
  @Matches(UUID_OR_ALL_REGEX, { message: 'libraryId must be a valid UUIDv4 or ALL' })
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Optional city/branch filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_BRANCH_TEXT_LENGTH)
  branchId?: string;

  @ApiPropertyOptional({ description: 'Optional plan name filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_FILTER_TEXT_LENGTH)
  plan?: string;

  @ApiPropertyOptional({ description: 'Optional account status filter', enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_STATUS_FILTERS })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_STATUS_FILTERS)
  status?: string;

  @ApiPropertyOptional({ description: 'Optional admin filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_BRANCH_TEXT_LENGTH)
  adminId?: string;

  @ApiPropertyOptional({ description: 'Optional payment status filter', enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUS_FILTERS })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUS_FILTERS)
  paymentStatus?: string;

  @ApiPropertyOptional({ description: 'Preset date range selector', enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_DATE_RANGES })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_DATE_RANGES)
  dateRange?: PlatformDateRange;

  @ApiPropertyOptional({ description: 'Search query by library name, code, city, or contact email' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_SEARCH_LENGTH)
  searchQuery?: string;

  @ApiPropertyOptional({ description: '1-based page number', default: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ description: 'Page size (1..100)', default: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_LIMIT)
  limit?: number = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Sort column', enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_FIELDS, default: 'createdDate' })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_FIELDS)
  sortBy?: string = 'createdDate';

  @ApiPropertyOptional({ description: 'Sort direction', enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_ORDERS)
  sortOrder?: PlatformSortOrder = 'desc';

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 start timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 end timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Output format projection', enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_OUTPUT_FORMATS, default: 'json' })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_OUTPUT_FORMATS)
  format?: 'json' | 'rag' = 'json';
}
