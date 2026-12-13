// RESPONSIBILITY: Validated export request DTO for analytics-security-reports (Rule 3, Rule 37, Rule 98).
// FLOW: HTTP POST Body -> SuperadminValidationPipe -> SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto -> CommandController

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsISO8601, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-filter.dto.js';

const UUID_OR_ALL_REGEX = /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

/**
 * Request DTO for exporting security analytics reports.
 * Intent: Validate export format and optional date/tenant filters (supports both direct and UI-nested filter shapes).
 * Edge Cases: Defaults exportFormat to CSV when omitted.
 * Side Effects: None.
 * AI Notes: Local WET DTO for analytics-security-reports.
 */
export class SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto {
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
    description: 'Export output format',
    enum: SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS,
    default: 'CSV',
  })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS)
  exportFormat?: (typeof SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS)[number] = 'CSV';

  @ApiPropertyOptional({
    description: 'Frontend export format alias',
    enum: ['excel', 'pdf', 'csv', 'print', 'download', 'json'],
  })
  @IsOptional()
  @IsIn(['excel', 'pdf', 'csv', 'print', 'download', 'json'])
  format?: 'excel' | 'pdf' | 'csv' | 'print' | 'download' | 'json';

  @ApiPropertyOptional({ description: 'Optional nested filter payload from UI', type: SuperadminAnalyticsSecurityReportsFilterDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SuperadminAnalyticsSecurityReportsFilterDto)
  filters?: SuperadminAnalyticsSecurityReportsFilterDto;

  @ApiPropertyOptional({ description: 'Optional idempotency key echoed in body' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  idempotencyKey?: string;
}
