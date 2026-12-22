// RESPONSIBILITY: Standard 8-state mock scenario catalog for standalone testing of analytics-security-reports (Rule 20, Gate 9).
// FLOW: harness / unit specs -> SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MOCK_SCENARIOS

import type { SecurityAnalyticsReportOverview } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

export type SecurityReportsMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface SecurityReportsMockScenario {
  readonly status: number;
  readonly errorCode?: string;
  readonly data: SecurityAnalyticsReportOverview | null;
}

export const ACTIVE_SECURITY_REPORT_FIXTURE: SecurityAnalyticsReportOverview = {
  blockedAttempts24h: 12,
  mfaAdoptionPercent: 50,
  generatedAt: '2026-06-15T10:00:00.000Z',
  kpis: {
    totalLogins: 110,
    failedLogins: 38,
    lockedAccounts: 1,
    permissionChanges: 12,
    dataExports: 3,
    suspiciousActivities: 2,
    threatDistribution: [
      { category: 'Failed Logins', count: 38, percentage: 69.1 },
      { category: 'Suspicious Activity', count: 2, percentage: 3.6 },
      { category: 'Permission Changes', count: 12, percentage: 21.8 },
      { category: 'Data Exports', count: 3, percentage: 5.5 },
    ],
  },
  auditTrends: [
    { period: '2026-06-14', successfulLogins: 60, failedLogins: 18, threatEvents: 1 },
    { period: '2026-06-15', successfulLogins: 50, failedLogins: 20, threatEvents: 1 },
  ],
  items: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      timestamp: '2026-06-15T09:50:00.000Z',
      libraryCode: 'CEN',
      libraryName: 'Central Library',
      branchName: 'Main Campus',
      plan: 'Pro Growth',
      status: 'ACTIVE',
      paymentStatus: 'OVERDUE',
      adminName: 'Security Admin',
      adminEmail: 'sec@library.test',
      eventType: 'SUSPICIOUS_ACTIVITY',
      severity: 'CRITICAL',
      ipAddress: '10.10.1.5',
      location: 'Pune, MH',
      details: 'Denied privilege escalation attempt',
    },
  ],
  totalCount: 1,
  page: 1,
  limit: 10,
  filterOptions: {
    libraries: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Central Library' }],
    branches: [{ id: '33333333-3333-4333-8333-333333333333', name: 'Main Campus' }],
    plans: ['Pro Growth'],
    statuses: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    paymentStatuses: ['PAID', 'PENDING', 'OVERDUE'],
    admins: [{ id: 'Security Admin', name: 'Security Admin' }],
  },
};

export const EMPTY_SECURITY_REPORT_FIXTURE: SecurityAnalyticsReportOverview = {
  blockedAttempts24h: 0,
  mfaAdoptionPercent: 0,
  generatedAt: '2026-06-15T10:00:00.000Z',
  kpis: {
    totalLogins: 0,
    failedLogins: 0,
    lockedAccounts: 0,
    permissionChanges: 0,
    dataExports: 0,
    suspiciousActivities: 0,
    threatDistribution: [
      { category: 'Failed Logins', count: 0, percentage: 0 },
      { category: 'Suspicious Activity', count: 0, percentage: 0 },
      { category: 'Permission Changes', count: 0, percentage: 0 },
      { category: 'Data Exports', count: 0, percentage: 0 },
    ],
  },
  auditTrends: [],
  items: [],
  totalCount: 0,
  page: 1,
  limit: 10,
  filterOptions: {
    libraries: [],
    branches: [],
    plans: [],
    statuses: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    paymentStatuses: ['PAID', 'PENDING', 'OVERDUE'],
    admins: [],
  },
};

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MOCK_SCENARIOS: Readonly<
  Record<SecurityReportsMockScenarioKey, SecurityReportsMockScenario>
> = {
  ACTIVE: { status: 200, data: ACTIVE_SECURITY_REPORT_FIXTURE },
  EMPTY: { status: 200, data: EMPTY_SECURITY_REPORT_FIXTURE },
  UNAUTHORIZED: { status: 401, errorCode: 'AUTH.UNAUTHORIZED', data: null },
  FORBIDDEN: { status: 403, errorCode: 'ANALYTICS.SECURITY_REPORTS.FORBIDDEN', data: null },
  NOT_FOUND: { status: 404, errorCode: 'ANALYTICS.SECURITY_REPORTS.NOT_FOUND', data: null },
  VALIDATION_ERROR: { status: 400, errorCode: 'ANALYTICS.SECURITY_REPORTS.VALIDATION_FAILED', data: null },
  SERVER_500: { status: 500, errorCode: 'ANALYTICS.SECURITY_REPORTS.QUERY_FAILED', data: null },
  TIMEOUT: { status: 504, errorCode: 'ANALYTICS.SECURITY_REPORTS.TIMEOUT', data: null },
};
