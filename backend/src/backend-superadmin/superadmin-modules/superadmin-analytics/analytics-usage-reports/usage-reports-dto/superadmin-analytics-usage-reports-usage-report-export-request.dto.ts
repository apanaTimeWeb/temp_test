// RESPONSIBILITY: Export command request DTO for analytics-usage-reports.
// FLOW: HTTP POST /export -> SuperadminValidationPipe -> SuperadminAnalyticsUsageReportsUsageReportExportRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsISO8601, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS,
  type SuperadminAnalyticsUsageReportsExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { SuperadminAnalyticsUsageReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-filter.dto.js';

const UUID_OR_ALL_REGEX = /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

/**
 * Request body DTO for exporting superadmin usage analytics reports.
 */
export class SuperadminAnalyticsUsageReportsUsageReportExportRequestDto {
  @ApiPropertyOptional({ description: 'Optional UUIDv4 library tenant filter or ALL' })
  @IsOptional()
  @IsString()
  @Matches(UUID_OR_ALL_REGEX, { message: 'libraryId must be a valid UUIDv4 or ALL' })
  libraryId?: string;

  @ApiPropertyOptional({
    description: 'Inclusive ISO-8601 UTC start date filter.',
    example: '2026-11-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Inclusive ISO-8601 UTC end date filter.',
    example: '2026-12-01T23:59:59.999Z',
  })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Export output format.',
    enum: SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS,
    default: 'CSV',
    example: 'CSV',
  })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS)
  exportFormat?: SuperadminAnalyticsUsageReportsExportFormat;

  @ApiPropertyOptional({
    description: 'Frontend export format alias.',
    enum: ['excel', 'pdf', 'csv', 'print', 'download', 'json'],
  })
  @IsOptional()
  @IsIn(['excel', 'pdf', 'csv', 'print', 'download', 'json'])
  format?: 'excel' | 'pdf' | 'csv' | 'print' | 'download' | 'json';

  @ApiPropertyOptional({ description: 'Optional nested filter payload from UI', type: SuperadminAnalyticsUsageReportsFilterDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SuperadminAnalyticsUsageReportsFilterDto)
  filters?: SuperadminAnalyticsUsageReportsFilterDto;

  @ApiPropertyOptional({ description: 'Optional idempotency key echoed in body' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  idempotencyKey?: string;
}
