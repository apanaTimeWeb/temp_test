// RESPONSIBILITY: Unit tests for analytics-usage-reports export audit logging, LAST_MONTH date range, and adminId/branchId SQL filters.
// FLOW: node --test -> superadmin-analytics-usage-reports-command-workflows.spec.ts -> Service | ReadRepository

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAnalyticsUsageReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.js';
import { SuperadminAnalyticsUsageReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-services/superadmin-analytics-usage-reports.service.js';

const ACTOR_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const ACTOR = {
  actorId: ACTOR_ID,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
} as const;

test('analytics-usage-reports resolves LAST_MONTH, binds adminId/branchId SQL filters, and writes export audit_logs + outbox_events', async () => {
  const executedQueries: Array<{ sql: string; params: unknown[] | undefined }> = [];
  const txQueries: Array<{ sql: string; params: unknown[] | undefined }> = [];

  const mockDataSource = {
    isInitialized: true,
    async query(sql: string, params?: unknown[]) {
      executedQueries.push({ sql, params });
      if (sql.includes('active_branches')) {
        return [{ active_branches: 4, total_members_cap: 200, total_staff_cap: 20, storage_quota_bytes: '10737418240', sms_cap: 500, whatsapp_cap: 300 }];
      }
      if (sql.includes('FROM public.branches WHERE deleted_at IS NULL')) {
        return [{ id: 'branch-1', name: 'Main Branch' }];
      }
      if (sql.includes('AS cnt FROM public.audit_logs')) return [{ cnt: 12 }];
      if (sql.includes('pg_database_size')) return [{ bytes: '1048576' }];
      if (sql.includes('AS total_count')) return [{ total_count: 1 }];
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

  const repo = new SuperadminAnalyticsUsageReportsReadRepository(mockDataSource as never);
  const service = new SuperadminAnalyticsUsageReportsService(repo);

  const exported = await service.exportReport(ACTOR, {
    format: 'csv',
    filters: {
      dateRange: 'LAST_MONTH',
      adminId: 'Usage Owner',
      branchId: 'Pune',
      status: 'PROVISIONING',
      plan: 'Pro Growth',
      paymentStatus: 'PAID',
    },
  });

  assert.equal(exported.format, 'CSV');
  const kpiQuery = executedQueries.find((q) => q.sql.includes('active_branches'));
  assert.ok(kpiQuery);
  assert.ok(kpiQuery.sql.includes('FROM public.branches'));
  assert.ok(typeof kpiQuery.params?.[1] === 'string' && kpiQuery.params[1].includes('T00:00:00.000Z'));
  assert.equal(kpiQuery.params?.[3], 'PROVISIONING');
  assert.equal(kpiQuery.params?.[4], 'Pro Growth');
  assert.equal(kpiQuery.params?.[5], 'PAID');
  assert.equal(kpiQuery.params?.[7], 'Usage Owner');
  assert.equal(kpiQuery.params?.[8], 'Pune');
  const kpis = exported.report.kpis as
    | { activeBranches?: number; consumptionBreakdown?: Array<{ percentage?: number }> }
    | undefined;
  const filterOptions = exported.report.filterOptions as
    | { branches?: Array<{ id: string; name: string }> }
    | undefined;
  assert.equal(kpis?.activeBranches, 4);
  assert.deepEqual(filterOptions?.branches, [{ id: 'branch-1', name: 'Main Branch' }]);
  assert.equal(kpis?.consumptionBreakdown?.[1]?.percentage, 1.2);
  assert.ok(txQueries.some((q) => q.sql.includes('INSERT INTO public.audit_logs')));
  assert.ok(txQueries.some((q) => q.sql.includes('INSERT INTO public.outbox_events')));
});
