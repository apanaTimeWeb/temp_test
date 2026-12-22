// RESPONSIBILITY: Validated export request DTO for analytics-billing-reports (Rule 3, Rule 37, Rule 98).
// FLOW: HTTP POST Body -> SuperadminValidationPipe -> SuperadminAnalyticsBillingReportsBillingReportExportRequestDto -> CommandController

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsISO8601, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';

import {
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_EXPORT_FORMATS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_FRONTEND_EXPORT_FORMATS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { SuperadminAnalyticsBillingReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-filter.dto.js';

import type {
  BillingExportFormat,
  BillingFrontendExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

const UUID_OR_ALL_REGEX = /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

/**
 * Request DTO for exporting billing analytics reports.
 * Intent: Validate export format and optional tenant/date filters (supports both direct and UI-nested filter shapes).
 * Edge Cases: Deliberately omits property default on exportFormat so frontend `format: 'download' | 'json'` is never masked.
 * Side Effects: None.
 * AI Notes: Keeps optional idempotencyKey for frontend payload parity with forbidNonWhitelisted; header remains authoritative (Rule 103).
 */
export class SuperadminAnalyticsBillingReportsBillingReportExportRequestDto {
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
    description: 'Canonical export output format (defaults to CSV in service when neither exportFormat nor format is provided)',
    enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_EXPORT_FORMATS,
  })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_BILLING_REPORTS_EXPORT_FORMATS)
  exportFormat?: BillingExportFormat;

  @ApiPropertyOptional({
    description: 'Frontend export format alias',
    enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_FRONTEND_EXPORT_FORMATS,
  })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_BILLING_REPORTS_FRONTEND_EXPORT_FORMATS)
  format?: BillingFrontendExportFormat;

  @ApiPropertyOptional({
    description: 'Optional nested filter payload from UI',
    type: SuperadminAnalyticsBillingReportsFilterDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => SuperadminAnalyticsBillingReportsFilterDto)
  filters?: SuperadminAnalyticsBillingReportsFilterDto;

  @ApiPropertyOptional({ description: 'Optional idempotency key echoed by frontend payload (header remains authoritative)' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_IDEMPOTENCY_KEY_LENGTH)
  idempotencyKey?: string;
}
