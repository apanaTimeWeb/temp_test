// RESPONSIBILITY: Deterministic seed constants and row builders for standalone analytics-usage-reports harness (Rule 20, Gate 8).
// FLOW: analytics-usage-reports.harness.ts -> unit specs

import type {
  SuperadminUsageReportsActor,
  UsageItemRow,
  UsageKpiRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

export const USAGE_REPORTS_SEED_ACTOR_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
export const USAGE_REPORTS_SEED_LIBRARY_ID = '11111111-1111-4111-8111-111111111111';

export const USAGE_REPORTS_SEED_ACTOR: SuperadminUsageReportsActor = {
  actorId: USAGE_REPORTS_SEED_ACTOR_ID,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
};

export const USAGE_REPORTS_UNAUTHORIZED_ACTOR: SuperadminUsageReportsActor = {
  actorId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  roleId: 'PLATFORM_ADMIN',
  permissions: [],
};

export function createSeededUsageRows(): {
  readonly kpis: UsageKpiRow;
  readonly item: UsageItemRow;
} {
  return {
    kpis: {
      active_branches: 4,
      total_members_cap: 200,
      total_staff_cap: 20,
      storage_quota_bytes: '10737418240',
      sms_cap: 500,
      whatsapp_cap: 300,
    },
    item: {
      id: USAGE_REPORTS_SEED_LIBRARY_ID,
      code: 'CEN',
      name: 'Central Library',
      branch_name: 'Main Branch',
      owner_name: 'Usage Owner',
      contact_email: 'owner@library.test',
      status: 'DRAFT',
      plan_name: 'Pro Growth',
      member_limit: 200,
      staff_limit: 20,
      storage_limit_bytes: '10737418240',
      sms_credits: 500,
      whatsapp_credits: 300,
      payment_status: 'PAID',
      api_calls: 12,
      last_active_at: '2026-12-19T12:00:00.000Z',
    },
  };
}
