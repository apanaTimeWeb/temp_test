// RESPONSIBILITY: Behavioral unit tests for analytics-platform-reports service, PostgreSQL read repository, export, and RAG mapper (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-platform-reports-query-workflows.spec.ts -> Service | ReadRepository | RagMapper

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAnalyticsPlatformReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';
import { SuperadminAnalyticsPlatformReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports-rag.mapper.js';
import { SuperadminAnalyticsPlatformReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';
import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
} as const;

test('analytics-platform-reports read repository executes parameterized SQL and never swallows DB errors', async () => {
  const queries: Array<{ sql: string; params: unknown[] }> = [];
  const mockDs = {
    isInitialized: true,
    async query(sql: string, params: unknown[]) {
      queries.push({ sql, params });
      return [{ active_cnt: 8, churned_cnt: 2, total_cnt: 10 }];
    },
  };

  const repo = new SuperadminAnalyticsPlatformReportsReadRepository(mockDs as never);
  const counts = await repo.getLibraryLifecycleCounts({
    libraryId: LIB_ID,
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-12-31T23:59:59.000Z',
  });
  assert.equal(counts.activeCount, 8);
  assert.equal(counts.churnedCount, 2);
  assert.equal(counts.totalCount, 10);
  assert.deepEqual(queries[0].params, [LIB_ID, '2026-01-01T00:00:00.000Z', '2026-12-31T23:59:59.000Z']);

  const failingRepo = new SuperadminAnalyticsPlatformReportsReadRepository({
    isInitialized: true,
    async query() {
      throw new Error('PG_TIMEOUT');
    },
  } as never);
  await assert.rejects(
    () => failingRepo.getLibraryLifecycleCounts(),
    (err: unknown) => err instanceof SuperadminAnalyticsPlatformReportsInternalException,
  );
});

test('analytics-platform-reports service computes churn/retention, rejects inverted dates, enforces RBAC, and awaits exportReport', async () => {
  const repo = new SuperadminAnalyticsPlatformReportsReadRepository({
    isInitialized: true,
    async query() {
      return [{ active_cnt: 8, churned_cnt: 2, total_cnt: 10 }];
    },
  } as never);
  const service = new SuperadminAnalyticsPlatformReportsService(repo);

  const report = await service.getReport(ACTOR);
  assert.equal(report.activeLibraries, 8);
  assert.equal(report.churnRatePercent, 20);
  assert.equal(report.netRetentionPercent, 80);

  const exported = await service.exportReport(ACTOR, { exportFormat: 'JSON' });
  assert.equal(exported.format, 'JSON');
  assert.equal(exported.report.activeLibraries, 8);

  await assert.rejects(
    () =>
      service.getReport(ACTOR, {
        startDate: '2026-12-31T00:00:00.000Z',
        endDate: '2026-01-01T00:00:00.000Z',
      }),
    /VALIDATION_FAILED/,
  );

  await assert.rejects(
    () => service.getReport({ actorId: 'a', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});

test('analytics-platform-reports RAG mapper formats compact markdown', () => {
  const rag = SuperadminAnalyticsPlatformReportsRagMapper.toRagDocument({
    activeLibraries: 8,
    netRetentionPercent: 80,
    churnRatePercent: 20,
    generatedAt: '2026-06-01T00:00:00.000Z',
    kpis: {
      totalLibraries: 10,
      totalBranches: 15,
      activeAccounts: 8,
      activeAccountsRate: 80,
      growthRate: 12,
      accountCreations: 3,
      accountCancellations: 2,
      churnRate: 20,
    },
    growthTimeline: [],
    statusDistribution: [],
    items: [],
    totalCount: 0,
    filterOptions: {
      libraries: [],
      branches: [],
      plans: [],
      statuses: [],
      paymentStatuses: [],
      admins: [],
    },
  });
  assert.equal(rag.format, 'rag');
  assert.ok(rag.document.includes('# Superadmin Platform Analytics Report'));
  assert.ok(rag.document.includes('80%'));
});
