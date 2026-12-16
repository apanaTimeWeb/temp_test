// RESPONSIBILITY: Unit tests for analytics-security-reports export audit logging, LAST_MONTH date range, and adminId/branchId SQL bindings.
// FLOW: node --test -> superadmin-analytics-security-reports-command-workflows.spec.ts -> Service | ReadRepository

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAnalyticsSecurityReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-read.repository.js';
import { SuperadminAnalyticsSecurityReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

const ACTOR_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ACTOR = {
  actorId: ACTOR_ID,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
} as const;

test('analytics-security-reports supports LAST_MONTH, binds adminId/branchId SQL filters, and writes export audit_logs + outbox_events', async () => {
  const executedQueries: Array<{ sql: string; params: unknown[] | undefined }> = [];
  const txQueries: Array<{ sql: string; params: unknown[] | undefined }> = [];

  const mockDataSource = {
    isInitialized: true,
    async query(sql: string, params?: unknown[]) {
      executedQueries.push({ sql, params });
      if (sql.includes('total_logins')) {
        return [{ total_logins: 5, failed_logins: 2, locked_accounts: 1, permission_changes: 0, data_exports: 1, suspicious_activities: 0 }];
      }
      if (sql.includes('total_count')) return [{ total_count: 1 }];
      if (sql.includes('FROM filtered_events') && sql.includes('LIMIT $10::int')) {
        return [
          {
            id: 'evt-1',
            occurred_at: '2026-06-01T10:00:00.000Z',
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
            details: 'Escalated privilege probe',
          },
        ];
      }
      if (sql.includes('FROM public.branches')) {
        return [{ id: 'branch-1', name: 'Main Campus' }];
      }
      return [];
    },
    async transaction(_iso: string, work: (m: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<void>) {
      await work({
        async query(sql: string, params?: unknown[]) {
          txQueries.push({ sql, params });
          if (sql.includes('FROM public.users')) return [{ id: ACTOR_ID }];
          return [];
        },
      });
    },
  };

  const repo = new SuperadminAnalyticsSecurityReportsReadRepository(mockDataSource as never);
  const service = new SuperadminAnalyticsSecurityReportsService(repo);

  const exported = await service.exportReport(ACTOR, {
    format: 'csv',
    filters: {
      dateRange: 'LAST_MONTH',
      adminId: 'Security Admin',
      branchId: 'Central Library',
      plan: 'Pro Growth',
      paymentStatus: 'OVERDUE',
    },
  });

  assert.equal(exported.format, 'CSV');
  const kpiQuery = executedQueries.find((q) => q.sql.includes('total_logins'));
  assert.ok(kpiQuery);
  assert.ok(typeof kpiQuery.params?.[0] === 'string' && kpiQuery.params[0].includes('T00:00:00.000Z'));
  assert.equal(kpiQuery.params?.[5], 'Security Admin');
  assert.equal(kpiQuery.params?.[6], 'Central Library');
  assert.equal(kpiQuery.params?.[7], 'Pro Growth');
  assert.equal(kpiQuery.params?.[8], 'OVERDUE');
  assert.equal(exported.report.items[0]?.branchName, 'Main Campus');
  assert.equal(exported.report.items[0]?.plan, 'Pro Growth');
  assert.equal(exported.report.items[0]?.paymentStatus, 'OVERDUE');
  assert.equal(exported.report.items[0]?.location, 'Pune, MH');
  assert.deepEqual(exported.report.filterOptions.branches, [{ id: 'branch-1', name: 'Main Campus' }]);
  assert.ok(txQueries.some((q) => q.sql.includes('INSERT INTO public.audit_logs')));
  assert.ok(txQueries.some((q) => q.sql.includes('INSERT INTO public.outbox_events')));
});
