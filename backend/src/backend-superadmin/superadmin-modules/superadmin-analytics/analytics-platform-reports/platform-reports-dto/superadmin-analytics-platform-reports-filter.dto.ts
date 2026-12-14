// RESPONSIBILITY: Validated filter DTO for analytics-platform-reports queries and report runs (Rule 3, Rule 17, Rule 37, Rule 98).
// FLOW: HTTP Query/Body -> SuperadminValidationPipe -> SuperadminAnalyticsPlatformReportsFilterDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

const UUID_OR_ALL_REGEX = /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

/**
 * Filter DTO for superadmin platform analytics report queries.
 * Intent: Validate optional libraryId, dateRange/ISO-8601 date range, table pagination/sorting, and RAG projection format.
 * Edge Cases: Rejects unknown properties via SuperadminValidationPipe (forbidNonWhitelisted); accepts 'ALL' sentinel for UI dropdowns.
 * Side Effects: None.
 * AI Notes: Local WET DTO for analytics-platform-reports.
 */
export class SuperadminAnalyticsPlatformReportsFilterDto {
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

  @ApiPropertyOptional({ description: 'Optional plan name filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  plan?: string;

  @ApiPropertyOptional({ description: 'Optional account status filter', enum: ['ALL', 'ACTIVE', 'SUSPENDED', 'INACTIVE', 'CHURNED', 'TRIAL', 'DRAFT', 'MAINTENANCE'] })
  @IsOptional()
  @IsIn(['ALL', 'ACTIVE', 'SUSPENDED', 'INACTIVE', 'CHURNED', 'TRIAL', 'DRAFT', 'MAINTENANCE'])
  status?: string;

  @ApiPropertyOptional({ description: 'Optional admin filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  adminId?: string;

  @ApiPropertyOptional({ description: 'Optional payment status filter', enum: ['ALL', 'PAID', 'PENDING', 'FAILED', 'OVERDUE'] })
  @IsOptional()
  @IsIn(['ALL', 'PAID', 'PENDING', 'FAILED', 'OVERDUE'])
  paymentStatus?: string;

  @ApiPropertyOptional({
    description: 'Preset date range selector',
    enum: ['today', 'last_7_days', 'last_30_days', 'last_90_days', 'this_year', 'all_time'],
  })
  @IsOptional()
  @IsIn(['today', 'last_7_days', 'last_30_days', 'last_90_days', 'this_year', 'all_time'])
  dateRange?: 'today' | 'last_7_days' | 'last_30_days' | 'last_90_days' | 'this_year' | 'all_time';

  @ApiPropertyOptional({ description: 'Search query by library name, code, city, or owner email' })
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
    enum: ['createdDate', 'libraryName', 'libraryCode', 'status', 'lastActiveDate'],
    default: 'createdDate',
  })
  @IsOptional()
  @IsIn(['createdDate', 'libraryName', 'libraryCode', 'status', 'lastActiveDate'])
  sortBy?: string = 'createdDate';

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
