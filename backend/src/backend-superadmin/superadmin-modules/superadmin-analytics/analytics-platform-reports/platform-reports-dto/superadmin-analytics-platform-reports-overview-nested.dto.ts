// RESPONSIBILITY: OpenAPI-annotated nested response DTOs for analytics-platform-reports overview (Rule 12, Rule 82A, Rule 116).
// FLOW: OverviewResponseDto -> Swagger OpenAPI schema

import { ApiProperty } from '@nestjs/swagger';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';

import type {
  PlatformAccountStatus,
  PlatformPaymentStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

export class PlatformReportKpisResponseDto {
  @ApiProperty({ example: 42 }) declare totalLibraries: number;
  @ApiProperty({ example: 68 }) declare totalBranches: number;
  @ApiProperty({ example: 38 }) declare activeAccounts: number;
  @ApiProperty({ example: 90.5 }) declare activeAccountsRate: number;
  @ApiProperty({ example: 92.8 }) declare growthRate: number;
  @ApiProperty({ example: 42 }) declare accountCreations: number;
  @ApiProperty({ example: 3 }) declare accountCancellations: number;
  @ApiProperty({ example: 7.1 }) declare churnRate: number;
}

export class PlatformGrowthTimelinePointResponseDto {
  @ApiProperty({ example: '2026-06' }) declare period: string;
  @ApiProperty({ example: 5 }) declare newLibraries: number;
  @ApiProperty({ example: 8 }) declare newBranches: number;
  @ApiProperty({ example: 38 }) declare activeTotal: number;
}

export class PlatformStatusDistributionResponseDto {
  @ApiProperty({ enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES }) declare status: PlatformAccountStatus;
  @ApiProperty({ example: 38 }) declare count: number;
  @ApiProperty({ example: 90.5 }) declare percentage: number;
}

export class PlatformLibraryReportItemResponseDto {
  @ApiProperty({ format: 'uuid' }) declare id: string;
  @ApiProperty({ example: 'Central Library' }) declare libraryName: string;
  @ApiProperty({ example: 'LIB-001' }) declare libraryCode: string;
  @ApiProperty({ example: 2 }) declare branchCount: number;
  @ApiProperty({ example: 'Bengaluru' }) declare city: string;
  @ApiProperty({ example: 'Karnataka' }) declare state: string;
  @ApiProperty({ example: 'Owner One' }) declare adminName: string;
  @ApiProperty({ example: 'owner@example.com' }) declare adminEmail: string;
  @ApiProperty({ example: 'Growth' }) declare plan: string;
  @ApiProperty({ enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES }) declare status: PlatformAccountStatus;
  @ApiProperty({ enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES }) declare paymentStatus: PlatformPaymentStatus;
  @ApiProperty({ example: '2026-01-10T00:00:00.000Z' }) declare createdDate: string;
  @ApiProperty({ example: '2026-06-01T00:00:00.000Z' }) declare lastActiveDate: string;
}

export class PlatformFilterOptionResponseDto {
  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111' }) declare id: string;
  @ApiProperty({ example: 'Central Library' }) declare name: string;
}

export class PlatformFilterOptionsResponseDto {
  @ApiProperty({ type: [PlatformFilterOptionResponseDto] }) declare libraries: PlatformFilterOptionResponseDto[];
  @ApiProperty({ type: [PlatformFilterOptionResponseDto] }) declare branches: PlatformFilterOptionResponseDto[];
  @ApiProperty({ type: [String] }) declare plans: string[];
  @ApiProperty({ enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES, isArray: true }) declare statuses: PlatformAccountStatus[];
  @ApiProperty({ enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES, isArray: true }) declare paymentStatuses: PlatformPaymentStatus[];
  @ApiProperty({ type: [PlatformFilterOptionResponseDto] }) declare admins: PlatformFilterOptionResponseDto[];
}
