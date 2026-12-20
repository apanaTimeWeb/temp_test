// RESPONSIBILITY: Standard 8-state mock scenario catalog for standalone testing of analytics-usage-reports (Rule 20, Gate 9).
// FLOW: harness / unit specs -> SUPERADMIN_ANALYTICS_USAGE_REPORTS_MOCK_SCENARIOS

import type { UsageReportOverviewResult } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

export type UsageReportsMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface UsageReportsMockScenario {
  readonly status: number;
  readonly errorCode?: string;
  readonly data: UsageReportOverviewResult | null;
}

export const ACTIVE_USAGE_REPORT_FIXTURE: UsageReportOverviewResult = {
  totalApiCalls30d: 137,
  totalStorageUsedGb: 0.022,
  generatedAt: '2026-12-20T00:00:00.000Z',
  kpis: {
    totalMembers: 500,
    totalStaff: 3,
    activeBranches: 1,
    storageUsedGb: 0.022,
    storageQuotaGb: 5,
    apiCallsCount: 137,
    smsConsumed: 500,
    whatsappConsumed: 200,
    consumptionBreakdown: [
      { label: 'PostgreSQL Storage', used: 0.022, limit: 5, unit: 'GB', percentage: 0.4 },
      { label: 'API & Audit Events', used: 137, limit: 1000, unit: 'calls', percentage: 13.7 },
    ],
  },
  usageTrends: [{ period: '2026-12-19', apiCalls: 42, storageGb: 0.022, messagingCount: 1 }],
  items: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      libraryCode: 'CEN',
      libraryName: 'Central Library',
      branchName: 'Main Branch',
      plan: 'Pro Growth',
      status: 'ACTIVE',
      paymentStatus: 'PAID',
      adminName: 'Usage Owner',
      adminEmail: 'owner@library.test',
      membersCount: 500,
      staffCount: 3,
      storageMb: 5120,
      apiCalls: 42,
      smsCount: 500,
      whatsappCount: 200,
      lastActiveDate: '2026-12-19T12:00:00.000Z',
    },
  ],
  totalCount: 1,
  page: 1,
  limit: 10,
  filterOptions: {
    libraries: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Central Library' }],
    branches: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Main Branch' }],
    plans: ['Pro Growth'],
    statuses: ['ACTIVE', 'PROVISIONING', 'SUSPENDED', 'DORMANT'],
    paymentStatuses: ['PAID', 'PENDING', 'OVERDUE'],
    admins: [{ id: 'Usage Owner', name: 'Usage Owner' }],
  },
};

export const EMPTY_USAGE_REPORT_FIXTURE: UsageReportOverviewResult = {
  totalApiCalls30d: 0,
  totalStorageUsedGb: 0,
  generatedAt: '2026-12-20T00:00:00.000Z',
  kpis: {
    totalMembers: 0,
    totalStaff: 0,
    activeBranches: 0,
    storageUsedGb: 0,
    storageQuotaGb: 100,
    apiCallsCount: 0,
    smsConsumed: 0,
    whatsappConsumed: 0,
    consumptionBreakdown: [
      { label: 'PostgreSQL Storage', used: 0, limit: 100, unit: 'GB', percentage: 0 },
      { label: 'API & Audit Events', used: 0, limit: 1000, unit: 'calls', percentage: 0 },
    ],
  },
  usageTrends: [],
  items: [],
  totalCount: 0,
  page: 1,
  limit: 10,
  filterOptions: {
    libraries: [],
    branches: [],
    plans: [],
    statuses: ['ACTIVE', 'PROVISIONING', 'SUSPENDED', 'DORMANT'],
    paymentStatuses: ['PAID', 'PENDING', 'OVERDUE'],
    admins: [],
  },
};

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_MOCK_SCENARIOS: Readonly<
  Record<UsageReportsMockScenarioKey, UsageReportsMockScenario>
> = {
  ACTIVE: { status: 200, data: ACTIVE_USAGE_REPORT_FIXTURE },
  EMPTY: { status: 200, data: EMPTY_USAGE_REPORT_FIXTURE },
  UNAUTHORIZED: { status: 401, errorCode: 'AUTH.UNAUTHORIZED', data: null },
  FORBIDDEN: { status: 403, errorCode: 'ANALYTICS.USAGE_REPORTS.FORBIDDEN', data: null },
  NOT_FOUND: { status: 404, errorCode: 'ANALYTICS.USAGE_REPORTS.NOT_FOUND', data: null },
  VALIDATION_ERROR: { status: 400, errorCode: 'ANALYTICS.USAGE_REPORTS.VALIDATION_FAILED', data: null },
  SERVER_500: { status: 500, errorCode: 'ANALYTICS.USAGE_REPORTS.INTERNAL_ERROR', data: null },
  TIMEOUT: { status: 504, errorCode: 'ANALYTICS.USAGE_REPORTS.TIMEOUT', data: null },
};
