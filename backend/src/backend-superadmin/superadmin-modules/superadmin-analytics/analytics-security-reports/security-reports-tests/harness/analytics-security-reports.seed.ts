// RESPONSIBILITY: Deterministic seed helpers for standalone analytics-security-reports harness and tests (Rule 20, Gate 8).
// FLOW: analytics-security-reports.harness.ts -> seed helpers

import type { SecurityAnalyticsActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

export const SECURITY_REPORTS_SEED_ACTOR_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
export const SECURITY_REPORTS_SEED_LIBRARY_ID = '22222222-2222-4222-8222-222222222222';
export const SECURITY_REPORTS_SEED_BRANCH_ID = '33333333-3333-4333-8333-333333333333';

export const SECURITY_REPORTS_SEED_ACTOR: SecurityAnalyticsActorContext = {
  actorId: SECURITY_REPORTS_SEED_ACTOR_ID,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
};

export const SECURITY_REPORTS_UNAUTHORIZED_ACTOR: SecurityAnalyticsActorContext = {
  actorId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  roleId: 'PLATFORM_ADMIN',
  permissions: [],
};

export function createSeededSecurityRows(): {
  readonly posture: { readonly cnt: number };
  readonly mfa: { readonly mfa_users: number; readonly total_users: number };
  readonly kpis: {
    readonly total_logins: number;
    readonly failed_logins: number;
    readonly locked_accounts: number;
    readonly permission_changes: number;
    readonly data_exports: number;
    readonly suspicious_activities: number;
  };
  readonly eventRow: {
    readonly id: string;
    readonly occurred_at: string;
    readonly ip_address: string;
    readonly event_type: string;
    readonly severity: string;
    readonly admin_name: string;
    readonly admin_email: string;
    readonly library_name: string;
    readonly library_code: string;
    readonly branch_name: string;
    readonly plan_name: string;
    readonly tenant_status: string;
    readonly payment_status: string;
    readonly location: string;
    readonly details: string;
  };
} {
  return {
    posture: { cnt: 12 },
    mfa: { mfa_users: 2, total_users: 4 },
    kpis: {
      total_logins: 110,
      failed_logins: 38,
      locked_accounts: 1,
      permission_changes: 12,
      data_exports: 3,
      suspicious_activities: 2,
    },
    eventRow: {
      id: '11111111-1111-4111-8111-111111111111',
      occurred_at: '2026-06-15T09:50:00.000Z',
      ip_address: '10.10.1.5',
      event_type: 'SUSPICIOUS_ACTIVITY',
      severity: 'CRITICAL',
      admin_name: 'Security Admin',
      admin_email: 'sec@library.test',
      library_name: 'Central Library',
      library_code: 'CEN',
      branch_name: 'Main Campus',
      plan_name: 'Pro Growth',
      tenant_status: 'ACTIVE',
      payment_status: 'OVERDUE',
      location: 'Pune, MH',
      details: 'Denied privilege escalation attempt',
    },
  };
}
