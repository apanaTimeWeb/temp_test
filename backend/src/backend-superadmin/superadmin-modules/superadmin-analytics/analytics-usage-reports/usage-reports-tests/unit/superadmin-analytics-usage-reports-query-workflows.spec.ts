// RESPONSIBILITY: Unit tests for analytics-usage-reports query flows, RBAC, single-bound NaN validation, LIKE escaping, sort allowlist, null timestamp safety, and PII-free RAG mapper (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-usage-reports-query-workflows.spec.ts

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  escapeLikePattern,
  normalizeAuditIpAddress,
  resolveDateBounds,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-domain/superadmin-analytics-usage-reports-calculations.domain.js';
import {
  SuperadminAnalyticsUsageReportsInternalException,
  SuperadminAnalyticsUsageReportsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';
import { resolveUsageSortClause } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-mappers/superadmin-analytics-usage-reports-filter.mapper.js';
import { SuperadminAnalyticsUsageReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-mappers/superadmin-analytics-usage-reports-rag.mapper.js';
import {
  ACTIVE_USAGE_REPORT_FIXTURE,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-tests/fixtures/superadmin-analytics-usage-reports-mock-scenarios.js';
import { createAnalyticsUsageReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-tests/harness/analytics-usage-reports.harness.js';
import {
  createSeededUsageRows,
  USAGE_REPORTS_SEED_ACTOR,
  USAGE_REPORTS_SEED_LIBRARY_ID,
  USAGE_REPORTS_UNAUTHORIZED_ACTOR,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-tests/harness/analytics-usage-reports.seed.js';

function createDefaultMockDs(executed: Array<{ sql: string; params?: readonly unknown[] }>) {
  const seeded = createSeededUsageRows();
  return {
    isInitialized: true,
    async query(sql: string, params?: readonly unknown[]) {
      executed.push({ sql, params });
      if (sql.includes('AS cnt FROM public.audit_logs')) return [{ cnt: 120 }];
      if (sql.includes('pg_database_size')) return [{ bytes: '2147483648' }];
      if (sql.includes('active_branches')) return [seeded.kpis];
      if (sql.includes('DATE_TRUNC')) return [{ period: '2026-12-19', api_calls: 12, messaging_count: 1 }];
      if (sql.includes('AS total_count')) return [{ total_count: 1 }];
      if (sql.includes('LIMIT $10::int OFFSET $11::int')) return [seeded.item];
      if (sql.includes('FROM public.branches WHERE deleted_at IS NULL')) return [{ id: 'br-1', name: 'Main Branch' }];
      if (sql.includes('FROM public.superadmin_saas_plans')) return [{ name: 'Pro Growth' }];
      if (sql.includes('FROM public.libraries WHERE deleted_at IS NULL')) return [{ id: USAGE_REPORTS_SEED_LIBRARY_ID, name: 'Central Library' }];
      return [];
    },
    async transaction() {
      return undefined;
    },
  };
}

test('read repository queries parameterized audit_logs with optional libraryId and never swallows DB errors', async () => {
  const captured: Array<{ sql: string; params?: readonly unknown[] }> = [];
  const { readRepo } = createAnalyticsUsageReportsHarness(createDefaultMockDs(captured));

  const metrics = await readRepo.getUsageMetrics({
    startDate: '2026-11-01T00:00:00.000Z',
    endDate: '2026-12-01T23:59:59.999Z',
  });
  assert.equal(metrics.totalApiCalls30d, 120);
  assert.equal(metrics.databaseBytes, 2147483648);
  assert.deepEqual(captured[0].params, ['2026-11-01T00:00:00.000Z', '2026-12-01T23:59:59.999Z']);

  await readRepo.getUsageMetrics({ libraryId: USAGE_REPORTS_SEED_LIBRARY_ID });
  assert.match(captured[2].sql, /library_id = \$1::uuid/);
  assert.deepEqual(captured[2].params, [USAGE_REPORTS_SEED_LIBRARY_ID]);

  const uninit = createAnalyticsUsageReportsHarness({
    isInitialized: false,
    async query() { return []; },
    async transaction() { return undefined; },
  });
  await assert.rejects(() => uninit.readRepo.getUsageMetrics(), SuperadminAnalyticsUsageReportsInternalException);

  const failing = createAnalyticsUsageReportsHarness({
    isInitialized: true,
    async query() { throw new Error('SECRET_PG_DRIVER_ERR'); },
    async transaction() { return undefined; },
  });
  await assert.rejects(
    () => failing.readRepo.getUsageMetrics(),
    (err: unknown) =>
      err instanceof SuperadminAnalyticsUsageReportsInternalException &&
      !err.message.includes('SECRET_PG_DRIVER_ERR'),
  );
});

test('service enforces RBAC, rejects single-bound NaN and inverted dates, escapes LIKE wildcards, and aligns libraryId filter', async () => {
  const captured: Array<{ sql: string; params?: readonly unknown[] }> = [];
  const { service } = createAnalyticsUsageReportsHarness(createDefaultMockDs(captured));

  const report = await service.getReport(USAGE_REPORTS_SEED_ACTOR, {
    libraryId: USAGE_REPORTS_SEED_LIBRARY_ID,
    searchQuery: '50%_lib\\name',
  });
  assert.equal(report.totalApiCalls30d, 120);
  assert.equal(report.totalStorageUsedGb, 2);
  assert.equal(report.items[0]?.status, 'PROVISIONING');

  const kpiQuery = captured.find((q) => q.sql.includes('active_branches'));
  assert.ok(kpiQuery?.sql.includes("ESCAPE '\\'"));
  assert.ok(kpiQuery?.sql.includes('COALESCE(l.owner_name'));
  assert.ok(kpiQuery?.sql.includes('COALESCE(br.primary_branch_name'));
  assert.equal(kpiQuery?.params?.[6], '%50\\%\\_lib\\\\name%');
  assert.ok(captured.some((q) => q.sql.includes('AS cnt FROM public.audit_logs') && q.sql.includes('library_id = $1::uuid')));

  await assert.rejects(
    () => service.getReport(USAGE_REPORTS_SEED_ACTOR, { startDate: '2026-12-10T00:00:00.000Z', endDate: '2026-12-01T00:00:00.000Z' }),
    SuperadminAnalyticsUsageReportsValidationException,
  );
  assert.throws(() => resolveDateBounds({ startDate: 'invalid-iso' }), SuperadminAnalyticsUsageReportsValidationException);
  assert.throws(() => resolveDateBounds({ endDate: 'invalid-iso' }), SuperadminAnalyticsUsageReportsValidationException);
  await assert.rejects(
    () => service.getReport(USAGE_REPORTS_UNAUTHORIZED_ACTOR),
    (err: unknown) => err instanceof Error && err.message.includes('ANALYTICS.USAGE_REPORTS.FORBIDDEN'),
  );
});

test('domain helpers guard prototype sort keys, validate IPs, preserve null timestamps, and RAG omits PII', async () => {
  assert.deepEqual(resolveUsageSortClause('__proto__', 'asc'), { column: 'COALESCE(act.api_calls, 0)', direction: 'ASC' });
  assert.deepEqual(resolveUsageSortClause('libraryName', 'desc'), { column: 'l.name', direction: 'DESC' });
  assert.equal(escapeLikePattern('a%b_c\\d'), 'a\\%b\\_c\\\\d');
  assert.equal(normalizeAuditIpAddress('10.1.2.3, 192.168.1.1'), '10.1.2.3');
  assert.equal(normalizeAuditIpAddress('not-an-ip'), null);

  const rag = SuperadminAnalyticsUsageReportsRagMapper.toRagDocument(ACTIVE_USAGE_REPORT_FIXTURE);
  assert.equal(rag.format, 'rag');
  assert.match(rag.document, /^# Superadmin Usage Analytics Report/);
  assert.ok(!rag.document.includes('owner@library.test'));
  assert.equal(Object.keys(SUPERADMIN_ANALYTICS_USAGE_REPORTS_MOCK_SCENARIOS).length, 8);

  const { analyticsRepo } = createAnalyticsUsageReportsHarness({
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('AS total_count')) return [{ total_count: 1 }];
      if (sql.includes('LIMIT $10::int OFFSET $11::int')) {
        return [{ id: 'lib-null-date', name: 'Null Date Lib', last_active_at: null }];
      }
      return [];
    },
    async transaction() { return undefined; },
  });
  const agg = await analyticsRepo.getUsageAnalyticsAggregate({}, { totalApiCalls30d: 0, databaseBytes: 0 });
  assert.equal(agg.items[0]?.lastActiveDate, '');
});
