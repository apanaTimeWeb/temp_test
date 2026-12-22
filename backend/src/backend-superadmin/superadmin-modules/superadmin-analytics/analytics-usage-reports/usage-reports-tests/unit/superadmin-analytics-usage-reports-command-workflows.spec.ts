// RESPONSIBILITY: Unit tests for analytics-usage-reports export workflows, top-level filter merging, truncation honesty, canonical outbox event, and fail-fast audit errors (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-usage-reports-command-workflows.spec.ts

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_ANALYTICS_USAGE_REPORTS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { SuperadminAnalyticsUsageReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';
import { createAnalyticsUsageReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-tests/harness/analytics-usage-reports.harness.js';
import {
  createSeededUsageRows,
  USAGE_REPORTS_SEED_ACTOR,
  USAGE_REPORTS_SEED_ACTOR_ID,
  USAGE_REPORTS_UNAUTHORIZED_ACTOR,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-tests/harness/analytics-usage-reports.seed.js';

test('exportReport merges LAST_MONTH/top-level filters, reports truncation, and writes canonical audit_logs + outbox_events', async () => {
  const executedQueries: Array<{ sql: string; params?: readonly unknown[] }> = [];
  const txQueries: Array<{ sql: string; params?: readonly unknown[] }> = [];
  const seeded = createSeededUsageRows();

  const { service } = createAnalyticsUsageReportsHarness({
    isInitialized: true,
    async query(sql: string, params?: readonly unknown[]) {
      executedQueries.push({ sql, params });
      if (sql.includes('active_branches')) return [seeded.kpis];
      if (sql.includes('FROM public.branches WHERE deleted_at IS NULL')) return [{ id: 'branch-1', name: 'Main Branch' }];
      if (sql.includes('AS cnt FROM public.audit_logs')) return [{ cnt: 12 }];
      if (sql.includes('pg_database_size')) return [{ bytes: '1048576' }];
      if (sql.includes('AS total_count')) return [{ total_count: 140 }];
      if (sql.includes('LIMIT $10::int OFFSET $11::int')) return [seeded.item];
      return [];
    },
    async transaction(_iso, work) {
      await work({
        async query(sql: string, params?: readonly unknown[]) {
          txQueries.push({ sql, params });
          if (sql.includes('FROM public.users')) return [{ id: USAGE_REPORTS_SEED_ACTOR_ID }];
          return [];
        },
      });
    },
  });

  const exported = await service.exportReport(USAGE_REPORTS_SEED_ACTOR, {
    format: 'download',
    ipAddress: '10.20.30.40, 172.16.0.1',
    filters: {
      dateRange: 'LAST_MONTH',
      adminId: 'Usage Owner',
      branchId: 'Pune',
      status: 'PROVISIONING',
      plan: 'Pro Growth',
      paymentStatus: 'PAID',
    },
  });

  assert.equal(exported.format, 'JSON');
  assert.ok(exported.message.includes('truncated from 140'));
  const kpiQuery = executedQueries.find((q) => q.sql.includes('active_branches'));
  assert.ok(kpiQuery && typeof kpiQuery.params?.[1] === 'string' && kpiQuery.params[1].includes('T00:00:00.000Z'));
  assert.equal(kpiQuery?.params?.[3], 'PROVISIONING');
  assert.equal(kpiQuery?.params?.[4], 'Pro Growth');
  assert.equal(kpiQuery?.params?.[5], 'PAID');
  assert.equal(kpiQuery?.params?.[7], 'Usage Owner');
  assert.equal(kpiQuery?.params?.[8], 'Pune');

  const auditInsert = txQueries.find((q) => q.sql.includes('INSERT INTO public.audit_logs'));
  assert.ok(auditInsert?.sql.includes('actor_role') && auditInsert?.sql.includes('ip_address'));
  assert.equal(auditInsert?.params?.[9], '10.20.30.40');

  const outboxInsert = txQueries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
  assert.equal(outboxInsert?.params?.[2], SUPERADMIN_ANALYTICS_USAGE_REPORTS_EVENTS.EXPORTED);
});

test('exportReport denies unauthorized actor and fails fast when DB is unavailable or transaction fails', async () => {
  const unavailable = createAnalyticsUsageReportsHarness({
    isInitialized: false,
    async query() { return []; },
    async transaction() { return undefined; },
  });

  await assert.rejects(
    () => unavailable.service.exportReport(USAGE_REPORTS_UNAUTHORIZED_ACTOR, { format: 'csv' }),
    (err: unknown) => err instanceof Error && err.message.includes('ANALYTICS.USAGE_REPORTS.FORBIDDEN'),
  );
  await assert.rejects(
    () =>
      unavailable.writeRepo.recordExportAudit({
        actorId: USAGE_REPORTS_SEED_ACTOR_ID,
        format: 'CSV',
        recordCount: 1,
        totalMatchedCount: 1,
      }),
    SuperadminAnalyticsUsageReportsInternalException,
  );

  const txFail = createAnalyticsUsageReportsHarness({
    isInitialized: true,
    async query() { return []; },
    async transaction() { throw new Error('RAW_PG_TX_FAILURE'); },
  });
  await assert.rejects(
    () =>
      txFail.writeRepo.recordExportAudit({
        actorId: USAGE_REPORTS_SEED_ACTOR_ID,
        format: 'JSON',
        recordCount: 1,
        totalMatchedCount: 1,
      }),
    (err: unknown) =>
      err instanceof SuperadminAnalyticsUsageReportsInternalException &&
      !err.message.includes('RAW_PG_TX_FAILURE'),
  );
});
