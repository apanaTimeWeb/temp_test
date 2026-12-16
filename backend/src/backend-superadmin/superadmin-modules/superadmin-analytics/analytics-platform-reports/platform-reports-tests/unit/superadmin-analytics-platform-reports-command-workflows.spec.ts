// RESPONSIBILITY: Unit tests for analytics-platform-reports query & export workflows, filter bindings, audit persistence, and RAG mapping.
// FLOW: node --test -> superadmin-analytics-platform-reports-command-workflows.spec.ts -> Service | ReadRepository | RagMapper

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAnalyticsPlatformReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports-rag.mapper.js';
import { SuperadminAnalyticsPlatformReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';
import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';

const ACTOR_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ACTOR = {
  actorId: ACTOR_ID,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
} as const;

test('analytics-platform-reports enforces RBAC, rejects inverted dates, passes adminId and branchId filters, and audits exports', async () => {
  const executedQueries: Array<{ sql: string; params: unknown[] | undefined }> = [];
  const txQueries: Array<{ sql: string; params: unknown[] | undefined }> = [];

  const mockDataSource = {
    isInitialized: true,
    async query(sql: string, params?: unknown[]) {
      executedQueries.push({ sql, params });
      if (sql.includes('AS active_cnt')) {
        return [{ active_cnt: 3, churned_cnt: 1, total_cnt: 4, total_branches: 9 }];
      }
      if (sql.includes('AS total_count')) {
        return [{ total_count: 4 }];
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

  const repo = new SuperadminAnalyticsPlatformReportsReadRepository(mockDataSource as never);
  const service = new SuperadminAnalyticsPlatformReportsService(repo);

  const report = await service.getReport(ACTOR, {
    branchId: 'Bengaluru',
    adminId: 'Owner A',
    status: 'INACTIVE',
    page: 2,
    limit: 10,
  });
  assert.equal(report.totalCount, 4);
  assert.equal(report.activeLibraries, 3);
  assert.equal(report.kpis.totalBranches, 9);

  const summaryQ = executedQueries.find((q) => q.sql.includes('AS active_cnt'));
  assert.ok(summaryQ);
  assert.ok(summaryQ.sql.includes('FROM public.branches'));
  assert.equal(summaryQ.params?.[3], 'INACTIVE');
  assert.equal(summaryQ.params?.[7], 'Owner A');
  assert.equal(summaryQ.params?.[8], 'Bengaluru');

  const exported = await service.exportReport(ACTOR, { format: 'json', filters: { branchId: 'Bengaluru' } });
  assert.equal(exported.format, 'JSON');
  assert.ok(txQueries.some((q) => q.sql.includes('INSERT INTO public.audit_logs')));
  assert.ok(txQueries.some((q) => q.sql.includes('INSERT INTO public.outbox_events')));

  await assert.rejects(
    () => service.getReport({ actorId: ACTOR_ID, roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );

  await assert.rejects(
    () => service.getReport(ACTOR, { startDate: '2026-12-31T00:00:00.000Z', endDate: '2026-01-01T00:00:00.000Z' }),
    /VALIDATION_FAILED/,
  );

  const rag = SuperadminAnalyticsPlatformReportsRagMapper.toRagDocument(report);
  assert.equal(rag.format, 'rag');
});
