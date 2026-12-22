// RESPONSIBILITY: Nested OpenAPI response DTOs matching frontend securityReportsOverviewSchema 1:1 (Rule 12, Rule 82A, Rule 116).
// FLOW: OverviewResponseDto -> Swagger/OpenAPI schema documentation

import { ApiProperty } from '@nestjs/swagger';

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENT_TYPES,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SEVERITIES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';

import type {
  SecurityAnalyticsEventType,
  SecurityAnalyticsSeverity,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

export class SecurityThreatDistributionItemDto {
  @ApiProperty({ example: 'Failed Logins' })
  declare category: string;

  @ApiProperty({ example: 12 })
  declare count: number;

  @ApiProperty({ example: 60.0 })
  declare percentage: number;
}

export class SecurityReportsKpisDto {
  @ApiProperty({ example: 110 })
  declare totalLogins: number;

  @ApiProperty({ example: 38 })
  declare failedLogins: number;

  @ApiProperty({ example: 0 })
  declare lockedAccounts: number;

  @ApiProperty({ example: 12 })
  declare permissionChanges: number;

  @ApiProperty({ example: 3 })
  declare dataExports: number;

  @ApiProperty({ example: 1 })
  declare suspiciousActivities: number;

  @ApiProperty({ type: [SecurityThreatDistributionItemDto] })
  declare threatDistribution: SecurityThreatDistributionItemDto[];
}

export class SecurityAuditTrendPointDto {
  @ApiProperty({ example: '2026-06-01' })
  declare period: string;

  @ApiProperty({ example: 25 })
  declare successfulLogins: number;

  @ApiProperty({ example: 4 })
  declare failedLogins: number;

  @ApiProperty({ example: 1 })
  declare threatEvents: number;
}

export class SecurityReportTableRecordDto {
  @ApiProperty()
  declare id: string;

  @ApiProperty({ format: 'date-time' })
  declare timestamp: string;

  @ApiProperty({ example: 'CORE' })
  declare libraryCode: string;

  @ApiProperty({ example: 'Platform Core' })
  declare libraryName: string;

  @ApiProperty({ example: 'HQ' })
  declare branchName: string;

  @ApiProperty({ example: 'Platform' })
  declare plan: string;

  @ApiProperty({ example: 'ACTIVE' })
  declare status: string;

  @ApiProperty({ example: 'PAID' })
  declare paymentStatus: string;

  @ApiProperty({ example: 'Superadmin' })
  declare adminName: string;

  @ApiProperty({ example: 'admin@library.test' })
  declare adminEmail: string;

  @ApiProperty({ enum: [...SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENT_TYPES] })
  declare eventType: SecurityAnalyticsEventType;

  @ApiProperty({ enum: [...SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SEVERITIES] })
  declare severity: SecurityAnalyticsSeverity;

  @ApiProperty({ example: '0.0.0.0' })
  declare ipAddress: string;

  @ApiProperty({ example: 'Platform Network' })
  declare location: string;

  @ApiProperty({ example: 'Authentication event' })
  declare details: string;
}

export class SecurityFilterOptionItemDto {
  @ApiProperty()
  declare id: string;

  @ApiProperty()
  declare name: string;
}

export class SecurityReportFilterOptionsDto {
  @ApiProperty({ type: [SecurityFilterOptionItemDto] })
  declare libraries: SecurityFilterOptionItemDto[];

  @ApiProperty({ type: [SecurityFilterOptionItemDto] })
  declare branches: SecurityFilterOptionItemDto[];

  @ApiProperty({ type: [String] })
  declare plans: string[];

  @ApiProperty({ type: [String] })
  declare statuses: string[];

  @ApiProperty({ type: [String] })
  declare paymentStatuses: string[];

  @ApiProperty({ type: [SecurityFilterOptionItemDto] })
  declare admins: SecurityFilterOptionItemDto[];
}
