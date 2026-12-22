// RESPONSIBILITY: OpenAPI-annotated command export response DTO for analytics-platform-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsPlatformReportsCommandController -> SuperadminAnalyticsPlatformReportsCommandResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-platform-report-overview-response.dto.js';

import type { PlatformExportFormat } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

/**
 * Response DTO for platform analytics report export command.
 * AI Notes: Mirrors frontend platformReportExportResponseSchema 1:1 (Rule 82A).
 */
export class SuperadminAnalyticsPlatformReportsCommandResponseDto {
  @ApiProperty({ format: 'date-time' }) declare exportedAt: string;
  @ApiProperty({ enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS, example: 'CSV' }) declare format: PlatformExportFormat;
  @ApiProperty({ example: 'Exported 12 platform records as CSV' }) declare message: string;
  @ApiProperty({ type: SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto }) declare report: SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto;
}
