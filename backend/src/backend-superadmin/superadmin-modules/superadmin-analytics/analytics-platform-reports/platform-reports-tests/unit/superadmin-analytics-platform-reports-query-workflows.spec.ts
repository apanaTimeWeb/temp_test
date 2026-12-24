// RESPONSIBILITY: Behavioral unit tests for analytics-platform-reports queries, analytics, filter safety, RAG PII masking, and 8-state catalog (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-platform-reports-query-workflows.spec.ts -> Service | ReadRepo | AnalyticsRepo | Mapper | RagMapper

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  computePlatformRetentionMetrics,
  escapeLikePattern,
  normalizeAuditIpAddress,
  resolveDateBounds,
  resolvePaginationBounds,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-domain/superadmin-analytics-platform-reports.domain.js';
import {
  SuperadminAnalyticsPlatformReportsInternalException,
  SuperadminAnalyticsPlatformReportsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';
import {
  buildPlatformLibraryFilterPredicate,
  resolvePlatformSortExpression,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports-filter.mapper.js';
import { mapPlatformLibraryItemRows } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports.mapper.js';
import { SuperadminAnalyticsPlatformReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports-rag.mapper.js';
import { SuperadminAnalyticsPlatformReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-analytics.repository.js';
import { SuperadminAnalyticsPlatformReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';
import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';
import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-tests/fixtures/superadmin-analytics-platform-reports-mock-scenarios.js';
import { createAnalyticsPlatformReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-tests/harness/analytics-platform-reports.harness.js';
import { ANALYTICS_PLATFORM_REPORTS_SEED_DATA } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-tests/harness/analytics-platform-reports.seed.js';

const ACTOR = {
  actorId: ANALYTICS_PLATFORM_REPORTS_SEED_DATA.actorId,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
} as const;

test('read repository runs parameterized lifecycle counts and sanitizes DB errors', async () => {
  const queries: Array<{ sql: string; params: unknown[] }> = [];
  const repo = new SuperadminAnalyticsPlatformReportsReadRepository({
    isInitialized: true,
    async query(sql: string, params: unknown[]) {
      queries.push({ sql, params });
      return [{ active_cnt: 8, churned_cnt: 2, total_cnt: 10 }];
    },
  } as never);

  const counts = await repo.getLibraryLifecycleCounts({
    libraryId: ANALYTICS_PLATFORM_REPORTS_SEED_DATA.libraryId,
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-12-31T23:59:59.000Z',
  });
  assert.equal(counts.activeCount, 8);
  assert.equal(counts.churnedCount, 2);
  assert.equal(counts.totalCount, 10);
  assert.deepEqual(queries[0].params, [
    ANALYTICS_PLATFORM_REPORTS_SEED_DATA.libraryId,
    '2026-01-01T00:00:00.000Z',
    '2026-12-31T23:59:59.000Z',
  ]);

  const failing = createAnalyticsPlatformReportsHarness({ mode: 'FAIL_QUERY' });
  await assert.rejects(
    () => failing.service.getReport(ACTOR),
    (err: unknown) => {
      assert.ok(err instanceof SuperadminAnalyticsPlatformReportsInternalException);
      assert.ok(!err.message.includes('SECRET_PLATFORM_PG_ERROR_DO_NOT_LEAK'));
      return true;
    },
  );
});

test('service computes consistent churn/retention/growth, fails fast without repos, and rejects invalid/inverted dates', async () => {
  const active = createAnalyticsPlatformReportsHarness({ mode: 'ACTIVE' });
  const report = await active.service.getReport(ACTOR);
  assert.equal(report.activeLibraries, 8);
  assert.equal(report.churnRatePercent, 20);
  assert.equal(report.netRetentionPercent, 80);
  assert.equal(report.kpis.growthRate, 0);
  assert.equal(computePlatformRetentionMetrics(10, 0, 10, 0, 10).growthRate, 0);
  assert.equal(computePlatformRetentionMetrics(12, 0, 12, 2, 10).growthRate, 20);

  const empty = createAnalyticsPlatformReportsHarness({ mode: 'EMPTY' });
  const emptyReport = await empty.service.getReport(ACTOR);
  assert.equal(emptyReport.netRetentionPercent, 100);
  assert.equal(emptyReport.kpis.growthRate, 0);
  assert.equal(emptyReport.kpis.activeAccountsRate, 0);
  assert.deepEqual(computePlatformRetentionMetrics(0, 0, 0), {
    churnRatePercent: 0,
    netRetentionPercent: 100,
    activeAccountsRate: 0,
    growthRate: 0,
  });

  const uninit = new SuperadminAnalyticsPlatformReportsService();
  await assert.rejects(
    () => uninit.getReport(ACTOR),
    (err: unknown) => err instanceof SuperadminAnalyticsPlatformReportsInternalException,
  );

  await assert.rejects(
    () => active.service.getReport(ACTOR, { startDate: '2026-12-31T00:00:00.000Z', endDate: '2026-01-01T00:00:00.000Z' }),
    (err: unknown) => err instanceof SuperadminAnalyticsPlatformReportsValidationException,
  );
  await assert.rejects(
    () => active.service.getReport(ACTOR, { startDate: 'bad-date' }),
    (err: unknown) => err instanceof SuperadminAnalyticsPlatformReportsValidationException,
  );
  await assert.rejects(
    () => active.service.getReport({ actorId: 'a', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});

test('filter predicate escapes ILIKE wildcards, guards sortBy prototype keys, and avoids fake timestamps', () => {
  assert.equal(escapeLikePattern('50%_lib\\x'), '50\\%\\_lib\\\\x');
  const { whereClause, params } = buildPlatformLibraryFilterPredicate({
    searchQuery: '50%_lib',
    status: 'INACTIVE',
  });
  assert.equal(params[6], '%50\\%\\_lib%');
  assert.ok(whereClause.includes("ESCAPE '\\'"));
  assert.ok(whereClause.includes("COALESCE(l.owner_name, '') ILIKE $7::text ESCAPE '\\'"));

  assert.equal(resolvePlatformSortExpression('constructor'), 'l.created_at');
  assert.equal(resolvePlatformSortExpression('toString'), 'l.created_at');
  assert.equal(resolvePlatformSortExpression('libraryName'), 'l.name');

  const mapped = mapPlatformLibraryItemRows([
    { id: '33333333-3333-4333-8333-333333333333', created_at: null, updated_at: null, branch_count: 0, owner_name: null, plan_name: null },
  ]);
  assert.equal(mapped[0].createdDate, '');
  assert.equal(mapped[0].lastActiveDate, '');
  assert.equal(mapped[0].branchCount, 0);
  assert.equal(mapped[0].adminName, '');
  assert.equal(mapped[0].plan, 'Unassigned');

  assert.deepEqual(resolveDateBounds({ startDate: '2026-12-01', endDate: '2026-12-11' }), {
    startDate: '2026-12-01T00:00:00.000Z',
    endDate: '2026-12-11T23:59:59.999Z',
  });
  const excl = buildPlatformLibraryFilterPredicate({ endDate: '2026-12-01T00:00:00.000Z', endExclusive: true });
  assert.ok(excl.whereClause.includes('l.created_at < $3::timestamptz'));

  assert.deepEqual(resolvePaginationBounds(Number.NaN, 999), { page: 1, limit: 100, offset: 0 });
  assert.equal(normalizeAuditIpAddress('invalid'), null);
});

test('RAG mapper omits contact_email PII and 8-state mock catalog covers all canonical states', () => {
  const activeOverview = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_MOCK_SCENARIOS.ACTIVE.data;
  assert.ok(activeOverview);
  const rag = SuperadminAnalyticsPlatformReportsRagMapper.toRagDocument(activeOverview);
  assert.equal(rag.format, 'rag');
  assert.ok(rag.document.includes('# Superadmin Platform Analytics Report'));
  assert.ok(rag.document.includes('80%'));
  assert.ok(!rag.document.includes('owner@example.com'));

  for (const key of ['ACTIVE', 'EMPTY', 'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'VALIDATION_ERROR', 'SERVER_500', 'TIMEOUT'] as const) {
    assert.ok(key in SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_MOCK_SCENARIOS, `Missing scenario ${key}`);
  }
});

test('analytics repository anchors 30d growth window to endDate when startDate is omitted', async () => {
  const captured: Array<{ sql: string; params: unknown[] }> = [];
  const repo = new SuperadminAnalyticsPlatformReportsAnalyticsRepository({
    isInitialized: true,
    async query(sql: string, params: unknown[]) {
      captured.push({ sql, params });
      if (sql.includes('AS new_30d_cnt')) {
        return [{ active_cnt: 5, churned_cnt: 0, total_cnt: 5, new_30d_cnt: 1, prior_30d_cnt: 4, total_branches: 5 }];
      }
      return [];
    },
  } as never);

  const res = await repo.getKpiAndBreakdown({ endDate: '2026-06-30T23:59:59.000Z' });
  assert.equal(res.kpis.growthRate, 25);
  assert.ok(captured[0].sql.includes("COALESCE($3::timestamptz, NOW()) - INTERVAL '30 days'"));
  assert.ok(captured[1].sql.includes("DATE_TRUNC('month', l.created_at AT TIME ZONE 'UTC')"));
  assert.ok(captured[0].sql.includes('i.invoice_date'));
});

test('service returns additive PaginationMeta and priorCohort uses exclusive end bound', async () => {
  const active = createAnalyticsPlatformReportsHarness({ mode: 'ACTIVE' });
  const report = await active.service.getReport(ACTOR, {
    startDate: '2026-06-01T00:00:00.000Z',
    endDate: '2026-06-30T23:59:59.000Z',
    page: 1,
    limit: 10,
  });
  assert.equal(report.page, 1);
  assert.equal(report.limit, 10);
  assert.equal(report.totalPages, 1);
  assert.equal(report.hasNextPage, false);
  assert.equal(report.hasPrevPage, false);
  const priorQ = active.executedQueries.find((q) => q.sql.includes('AS cnt FROM') || (q.sql.includes('SELECT count(*)::int AS cnt') && q.sql.includes('l.created_at < $3::timestamptz')));
  assert.ok(priorQ);
  const rag = SuperadminAnalyticsPlatformReportsRagMapper.toRagDocument(report);
  assert.ok(rag.document.includes('page 1 of 1'));
});
