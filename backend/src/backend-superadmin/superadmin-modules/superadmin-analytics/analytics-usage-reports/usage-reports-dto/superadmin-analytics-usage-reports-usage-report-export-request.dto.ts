// RESPONSIBILITY: Export command request DTO for analytics-usage-reports (Rule 3, Rule 37, Rule 98).
// FLOW: HTTP POST /export -> SuperadminValidationPipe -> SuperadminAnalyticsUsageReportsUsageReportExportRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsISO8601, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_UI_EXPORT_FORMATS,
  UUID_OR_ALL_REGEX,
  type SuperadminAnalyticsUsageReportsExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { SuperadminAnalyticsUsageReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-filter.dto.js';

import type { UsageAnalyticsUiExportFormat } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

/**
 * Request body DTO for exporting superadmin usage analytics reports.
 */
export class SuperadminAnalyticsUsageReportsUsageReportExportRequestDto {
  @ApiPropertyOptional({ description: 'Optional UUIDv4 library tenant filter or ALL' })
  @IsOptional()
  @IsString()
  @Matches(UUID_OR_ALL_REGEX, { message: 'libraryId must be a valid UUIDv4 or ALL' })
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 UTC start date filter', example: '2026-11-01T00:00:00.000Z' })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 UTC end date filter', example: '2026-12-01T23:59:59.999Z' })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Canonical export output format (defaults to CSV when neither exportFormat nor format is provided)',
    enum: [...SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS],
  })
  @IsOptional()
  @IsIn([...SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS])
  exportFormat?: SuperadminAnalyticsUsageReportsExportFormat;

  @ApiPropertyOptional({
    description: 'Frontend export format alias',
    enum: [...SUPERADMIN_ANALYTICS_USAGE_REPORTS_UI_EXPORT_FORMATS],
  })
  @IsOptional()
  @IsIn([...SUPERADMIN_ANALYTICS_USAGE_REPORTS_UI_EXPORT_FORMATS])
  format?: UsageAnalyticsUiExportFormat;

  @ApiPropertyOptional({
    description: 'Optional nested filter payload from UI',
    type: SuperadminAnalyticsUsageReportsFilterDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => SuperadminAnalyticsUsageReportsFilterDto)
  filters?: SuperadminAnalyticsUsageReportsFilterDto;

  @ApiPropertyOptional({ description: 'Optional idempotency key echoed in body for frontend contract parity' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  idempotencyKey?: string;
}
