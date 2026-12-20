// RESPONSIBILITY: Nested OpenAPI response DTOs matching frontend usageReportsOverviewSchema 1:1 (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto -> Swagger/OpenAPI schema documentation

import { ApiProperty } from '@nestjs/swagger';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_PAYMENT_STATUSES,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_STATUSES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';

import type {
  UsageTablePaymentStatus,
  UsageTableStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

export class UsageConsumptionBreakdownItemDto {
  @ApiProperty({ example: 'PostgreSQL Storage' }) declare label: string;
  @ApiProperty({ example: 0.022 }) declare used: number;
  @ApiProperty({ example: 25 }) declare limit: number;
  @ApiProperty({ example: 'GB' }) declare unit: string;
  @ApiProperty({ example: 0.1 }) declare percentage: number;
}

export class UsageReportsKpisDto {
  @ApiProperty({ example: 2250 }) declare totalMembers: number;
  @ApiProperty({ example: 15 }) declare totalStaff: number;
  @ApiProperty({ example: 4 }) declare activeBranches: number;
  @ApiProperty({ example: 0.022 }) declare storageUsedGb: number;
  @ApiProperty({ example: 25 }) declare storageQuotaGb: number;
  @ApiProperty({ example: 137 }) declare apiCallsCount: number;
  @ApiProperty({ example: 2000 }) declare smsConsumed: number;
  @ApiProperty({ example: 800 }) declare whatsappConsumed: number;
  @ApiProperty({ type: [UsageConsumptionBreakdownItemDto] }) declare consumptionBreakdown: UsageConsumptionBreakdownItemDto[];
}

export class UsageTrendPointDto {
  @ApiProperty({ example: '2026-12-19' }) declare period: string;
  @ApiProperty({ example: 42 }) declare apiCalls: number;
  @ApiProperty({ example: 0.022 }) declare storageGb: number;
  @ApiProperty({ example: 1 }) declare messagingCount: number;
}

export class UsageReportTableRecordDto {
  @ApiProperty() declare id: string;
  @ApiProperty({ example: 'CEN' }) declare libraryCode: string;
  @ApiProperty({ example: 'Central Library' }) declare libraryName: string;
  @ApiProperty({ example: 'Main Branch' }) declare branchName: string;
  @ApiProperty({ example: 'Pro Plan' }) declare plan: string;
  @ApiProperty({ enum: [...SUPERADMIN_ANALYTICS_USAGE_REPORTS_STATUSES] }) declare status: UsageTableStatus;
  @ApiProperty({ enum: [...SUPERADMIN_ANALYTICS_USAGE_REPORTS_PAYMENT_STATUSES] }) declare paymentStatus: UsageTablePaymentStatus;
  @ApiProperty({ example: 'Platform Owner' }) declare adminName: string;
  @ApiProperty({ example: 'owner@library.test' }) declare adminEmail: string;
  @ApiProperty({ example: 500 }) declare membersCount: number;
  @ApiProperty({ example: 3 }) declare staffCount: number;
  @ApiProperty({ example: 5120 }) declare storageMb: number;
  @ApiProperty({ example: 25 }) declare apiCalls: number;
  @ApiProperty({ example: 500 }) declare smsCount: number;
  @ApiProperty({ example: 200 }) declare whatsappCount: number;
  @ApiProperty({ format: 'date-time' }) declare lastActiveDate: string;
}

export class UsageFilterOptionItemDto {
  @ApiProperty() declare id: string;
  @ApiProperty() declare name: string;
}

export class UsageReportFilterOptionsDto {
  @ApiProperty({ type: [UsageFilterOptionItemDto] }) declare libraries: UsageFilterOptionItemDto[];
  @ApiProperty({ type: [UsageFilterOptionItemDto] }) declare branches: UsageFilterOptionItemDto[];
  @ApiProperty({ type: [String] }) declare plans: string[];
  @ApiProperty({ type: [String] }) declare statuses: string[];
  @ApiProperty({ type: [String] }) declare paymentStatuses: string[];
  @ApiProperty({ type: [UsageFilterOptionItemDto] }) declare admins: UsageFilterOptionItemDto[];
}
