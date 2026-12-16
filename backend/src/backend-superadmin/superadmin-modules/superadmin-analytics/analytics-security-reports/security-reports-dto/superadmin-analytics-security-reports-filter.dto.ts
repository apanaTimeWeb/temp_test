// RESPONSIBILITY: Validated filter DTO for analytics-security-reports queries and report runs (Rule 3, Rule 17, Rule 37, Rule 98).
// FLOW: HTTP Query/Body -> SuperadminValidationPipe -> SuperadminAnalyticsSecurityReportsFilterDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

const UUID_OR_ALL_REGEX = /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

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
    description: 'Preset date range selector',
    enum: ['today', 'last_7_days', 'last_30_days', 'last_90_days', 'this_year', 'all_time'],
  })
  @IsOptional()
  @IsIn([
    'today',
    'last_7_days',
    'last_30_days',
    'last_90_days',
    'this_year',
    'all_time',
    'TODAY',
    'THIS_WEEK',
    'THIS_MONTH',
    'LAST_MONTH',
    'THIS_YEAR',
    'LAST_30_DAYS',
    'LAST_90_DAYS',
    'ALL_TIME',
  ])
  dateRange?:
    | 'today'
    | 'last_7_days'
    | 'last_30_days'
    | 'last_90_days'
    | 'this_year'
    | 'all_time'
    | 'TODAY'
    | 'THIS_WEEK'
    | 'THIS_MONTH'
    | 'LAST_MONTH'
    | 'THIS_YEAR'
    | 'LAST_30_DAYS'
    | 'LAST_90_DAYS'
    | 'ALL_TIME';

  @ApiPropertyOptional({ description: 'Search query by IP, email, operation, or details' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  searchQuery?: string;

  @ApiPropertyOptional({ description: '1-based page number', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Page size (1..100)', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Sort column',
    enum: ['timestamp', 'severity', 'eventType', 'ipAddress'],
    default: 'timestamp',
  })
  @IsOptional()
  @IsIn(['timestamp', 'severity', 'eventType', 'ipAddress'])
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
