// RESPONSIBILITY: Standard 8-state mock scenario catalog for analytics-platform-reports offline tests (Gate 9).
// FLOW: Unit tests & standalone harness -> superadmin-analytics-platform-reports-mock-scenarios.ts

import { HttpStatus } from '@nestjs/common';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';

import type { PlatformAnalyticsReportOverview } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

export type PlatformReportsMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface PlatformReportsMockScenarioEntry {
  readonly statusCode: HttpStatus;
  readonly success: boolean;
  readonly data: PlatformAnalyticsReportOverview | null;
  readonly errorCode?: string;
  readonly message: string;
}

const SAMPLE_OVERVIEW: PlatformAnalyticsReportOverview = {
  activeLibraries: 8,
  netRetentionPercent: 80,
  churnRatePercent: 20,
  generatedAt: '2026-06-01T00:00:00.000Z',
  kpis: {
    totalLibraries: 10,
    totalBranches: 15,
    activeAccounts: 8,
    activeAccountsRate: 80,
    growthRate: 80,
    accountCreations: 10,
    accountCancellations: 2,
    churnRate: 20,
  },
  growthTimeline: [{ period: '2026-06', newLibraries: 10, newBranches: 15, activeTotal: 8 }],
  statusDistribution: [
    { status: 'ACTIVE', count: 8, percentage: 80 },
    { status: 'CHURNED', count: 2, percentage: 20 },
  ],
  items: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      libraryName: 'Central Library',
      libraryCode: 'LIB-001',
      branchCount: 2,
      city: 'Bengaluru',
      state: 'Karnataka',
      adminName: 'Owner One',
      adminEmail: 'owner@example.com',
      plan: 'Growth',
      status: 'ACTIVE',
      paymentStatus: 'PAID',
      createdDate: '2026-01-10T00:00:00.000Z',
      lastActiveDate: '2026-06-01T00:00:00.000Z',
    },
  ],
  totalCount: 1,
  filterOptions: {
    libraries: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Central Library' }],
    branches: [{ id: 'Bengaluru', name: 'Bengaluru' }],
    plans: ['Growth'],
    statuses: [...SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES],
    paymentStatuses: [...SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES],
    admins: [{ id: 'Owner One', name: 'Owner One' }],
  },
};

const EMPTY_OVERVIEW: PlatformAnalyticsReportOverview = {
  activeLibraries: 0,
  netRetentionPercent: 100,
  churnRatePercent: 0,
  generatedAt: '2026-06-01T00:00:00.000Z',
  kpis: {
    totalLibraries: 0,
    totalBranches: 0,
    activeAccounts: 0,
    activeAccountsRate: 0,
    growthRate: 0,
    accountCreations: 0,
    accountCancellations: 0,
    churnRate: 0,
  },
  growthTimeline: [],
  statusDistribution: [],
  items: [],
  totalCount: 0,
  filterOptions: {
    libraries: [],
    branches: [],
    plans: [],
    statuses: [...SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES],
    paymentStatuses: [...SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES],
    admins: [],
  },
};

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_MOCK_SCENARIOS: Readonly<
  Record<PlatformReportsMockScenarioKey, PlatformReportsMockScenarioEntry>
> = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    data: SAMPLE_OVERVIEW,
    message: 'Platform analytics overview retrieved successfully.',
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    data: EMPTY_OVERVIEW,
    message: 'Platform analytics overview retrieved successfully.',
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    data: null,
    errorCode: 'AUTH.TOKEN.MISSING',
    message: 'Authentication required.',
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    data: null,
    errorCode: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.FORBIDDEN,
    message: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.FORBIDDEN,
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    data: null,
    errorCode: 'ANALYTICS.PLATFORM_REPORTS.NOT_FOUND',
    message: 'Requested platform analytics segment was not found.',
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    data: null,
    errorCode: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.VALIDATION_FAILED,
    message: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.INVALID_DATE_RANGE,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    data: null,
    errorCode: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
    message: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    data: null,
    errorCode: 'ANALYTICS.PLATFORM_REPORTS.TIMEOUT',
    message: 'Platform analytics query timed out.',
  },
};
