// RESPONSIBILITY: Validated export request DTO for analytics-platform-reports (Rule 3, Rule 37, Rule 98).
// FLOW: HTTP POST Body -> SuperadminValidationPipe -> SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto -> CommandController

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsISO8601, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_FRONTEND_EXPORT_FORMATS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { SuperadminAnalyticsPlatformReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-filter.dto.js';

import type {
  PlatformExportFormat,
  PlatformFrontendExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

const UUID_OR_ALL_REGEX = /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

/**
 * Request DTO for exporting platform analytics reports.
 * Edge Cases: Deliberately omits property default on exportFormat so frontend `format: 'download' | 'json'` is never masked.
 * AI Notes: Keeps optional idempotencyKey for frontend payload parity; header remains authoritative (Rule 103).
 */
export class SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto {
  @ApiPropertyOptional({ description: 'Optional UUIDv4 library tenant filter or ALL' })
  @IsOptional()
  @IsString()
  @Matches(UUID_OR_ALL_REGEX, { message: 'libraryId must be a valid UUIDv4 or ALL' })
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 start timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 end timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Canonical export format (defaults to CSV in service when neither exportFormat nor format is set)',
    enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS,
  })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS)
  exportFormat?: PlatformExportFormat;

  @ApiPropertyOptional({
    description: 'Frontend export format alias',
    enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_FRONTEND_EXPORT_FORMATS,
  })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_FRONTEND_EXPORT_FORMATS)
  format?: PlatformFrontendExportFormat;

  @ApiPropertyOptional({ description: 'Optional nested filter payload from UI', type: SuperadminAnalyticsPlatformReportsFilterDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SuperadminAnalyticsPlatformReportsFilterDto)
  filters?: SuperadminAnalyticsPlatformReportsFilterDto;

  @ApiPropertyOptional({ description: 'Optional idempotency key echoed by frontend payload (header remains authoritative)' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_IDEMPOTENCY_KEY_LENGTH)
  idempotencyKey?: string;
}
