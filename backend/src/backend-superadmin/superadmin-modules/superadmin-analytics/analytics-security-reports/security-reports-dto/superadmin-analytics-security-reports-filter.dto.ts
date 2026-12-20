// RESPONSIBILITY: Validated filter DTO for analytics-security-reports queries and report runs (Rule 3, Rule 17, Rule 37, Rule 98).
// FLOW: HTTP Query/Body -> SuperadminValidationPipe -> SuperadminAnalyticsSecurityReportsFilterDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_DATE_RANGES,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SORT_FIELDS,
  UUID_OR_ALL_REGEX,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';

import type { SecurityAnalyticsDateRange } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

/**
 * Filter DTO for superadmin security analytics report queries.
 * Intent: Validate optional ISO-8601/preset date range, tenant/security filters, pagination, and RAG projection format.
 * Edge Cases: Rejects unknown properties via SuperadminValidationPipe (forbidNonWhitelisted).
 * Side Effects: None.
 * AI Notes: Local WET DTO for analytics-security-reports.
 */
export class SuperadminAnalyticsSecurityReportsFilterDto {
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

  @ApiPropertyOptional({ description: 'Optional status/severity/event filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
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
    enum: [...SUPERADMIN_ANALYTICS_SECURITY_REPORTS_DATE_RANGES],
  })
  @IsOptional()
  @IsIn([...SUPERADMIN_ANALYTICS_SECURITY_REPORTS_DATE_RANGES])
  dateRange?: SecurityAnalyticsDateRange;

  @ApiPropertyOptional({ description: 'Search query by IP, email, admin, library, operation, or details' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  searchQuery?: string;

  @ApiPropertyOptional({ description: '1-based page number', default: SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ description: 'Page size (1..100)', default: SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.DEFAULT_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.MAX_LIMIT)
  limit?: number = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({
    description: 'Sort column',
    enum: [...SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SORT_FIELDS],
    default: 'timestamp',
  })
  @IsOptional()
  @IsIn([...SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SORT_FIELDS])
  sortBy?: string = 'timestamp';

  @ApiPropertyOptional({ description: 'Sort direction', enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';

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
