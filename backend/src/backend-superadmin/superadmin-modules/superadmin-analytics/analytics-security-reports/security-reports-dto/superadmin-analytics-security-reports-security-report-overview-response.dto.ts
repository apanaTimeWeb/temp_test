// RESPONSIBILITY: OpenAPI-annotated overview response DTO for analytics-security-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

import {
  SecurityAuditTrendPointDto,
  SecurityReportFilterOptionsDto,
  SecurityReportsKpisDto,
  SecurityReportTableRecordDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-overview-nested.dto.js';

/**
 * Response DTO for platform security posture analytics overview.
 * Intent: Expose posture KPIs, audit trends, paginated security event rows, and filter options matching frontend Zod schema 1:1.
 * Edge Cases: None.
 * Side Effects: None.
 * AI Notes: Wrapped by SuperadminResponseInterceptor into ApiSuccess<T>.
 */
export class SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto {
  @ApiProperty({ example: 14 })
  declare blockedAttempts24h: number;

  @ApiProperty({ example: 50.0 })
  declare mfaAdoptionPercent: number;

  @ApiProperty({ format: 'date-time' })
  declare generatedAt: string;

  @ApiProperty({ type: SecurityReportsKpisDto })
  declare kpis: SecurityReportsKpisDto;

  @ApiProperty({ type: [SecurityAuditTrendPointDto] })
  declare auditTrends: SecurityAuditTrendPointDto[];

  @ApiProperty({ type: [SecurityReportTableRecordDto] })
  declare items: SecurityReportTableRecordDto[];

  @ApiProperty({ example: 285 })
  declare totalCount: number;

  @ApiProperty({ example: 1 })
  declare page: number;

  @ApiProperty({ example: 10 })
  declare limit: number;

  @ApiProperty({ type: SecurityReportFilterOptionsDto })
  declare filterOptions: SecurityReportFilterOptionsDto;
}
