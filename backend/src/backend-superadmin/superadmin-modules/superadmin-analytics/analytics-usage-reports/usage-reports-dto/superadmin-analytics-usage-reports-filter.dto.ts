// RESPONSIBILITY: Request query/body filter DTO for analytics-usage-reports.
// FLOW: HTTP Query/Body -> SuperadminValidationPipe -> SuperadminAnalyticsUsageReportsFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

const UUID_OR_ALL_REGEX = /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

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
  dateRange?: string;

  @ApiPropertyOptional({ description: 'Search query by library name, code, or owner email' })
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
    enum: ['apiCalls', 'storageMb', 'membersCount', 'libraryName', 'lastActiveDate'],
    default: 'apiCalls',
  })
  @IsOptional()
  @IsIn(['apiCalls', 'storageMb', 'membersCount', 'libraryName', 'lastActiveDate'])
  sortBy?: string = 'apiCalls';

  @ApiPropertyOptional({ description: 'Sort direction', enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';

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
