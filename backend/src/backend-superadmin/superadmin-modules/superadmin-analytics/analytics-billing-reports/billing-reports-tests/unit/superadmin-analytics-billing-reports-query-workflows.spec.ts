// RESPONSIBILITY: Behavioral unit tests for analytics-billing-reports service, PostgreSQL read repository, export, and RAG mapper (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-billing-reports-query-workflows.spec.ts -> Service | ReadRepository | RagMapper

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAnalyticsBillingReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';
import { SuperadminAnalyticsBillingReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-mappers/superadmin-analytics-billing-reports-rag.mapper.js';
import { SuperadminAnalyticsBillingReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
} as const;

test('analytics-billing-reports read repository queries amount_minor and payment_status and never swallows DB errors', async () => {
  const queries: Array<{ sql: string; params: unknown[] }> = [];
  const mockDs = {
    isInitialized: true,
    async query(sql: string, params: unknown[]) {
      queries.push({ sql, params });
      return [{ paid_minor: '500000', total_minor: '1000000' }];
    },
  };

  const repo = new SuperadminAnalyticsBillingReportsReadRepository(mockDs as never);
  const totals = await repo.getInvoiceTotals({
    libraryId: LIB_ID,
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-12-31T23:59:59.000Z',
  });
  assert.equal(totals.paidMinor, '500000');
  assert.equal(totals.totalMinor, '1000000');
  assert.ok(queries[0].sql.includes('amount_minor'));
  assert.ok(queries[0].sql.includes('payment_status'));
  assert.deepEqual(queries[0].params, [LIB_ID, '2026-01-01T00:00:00.000Z', '2026-12-31T23:59:59.000Z']);

  const failingRepo = new SuperadminAnalyticsBillingReportsReadRepository({
    isInitialized: true,
    async query() {
      throw new Error('COLUMN_NOT_FOUND');
    },
  } as never);
  await assert.rejects(
    () => failingRepo.getInvoiceTotals(),
    (err: unknown) => err instanceof SuperadminAnalyticsBillingReportsInternalException,
  );
});

test('analytics-billing-reports service computes BIGINT metrics, rejects inverted dates, enforces RBAC, and awaits exportReport', async () => {
  const repo = new SuperadminAnalyticsBillingReportsReadRepository({
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('paid_minor')) {
        return [{ paid_minor: '590000', total_minor: '1180000' }];
      }
      if (sql.includes('COUNT(*)::int AS total_count')) {
        return [{ total_count: 0 }];
      }
      return [];
    },
  } as never);
  const service = new SuperadminAnalyticsBillingReportsService(repo);

  const report = await service.getReport(ACTOR);
  assert.equal(report.mrrInr, 5900);
  assert.equal(report.arrInr, 70800);
  assert.equal(report.collectionEfficiencyPercent, 50);
  assert.equal(report.currency, 'INR');

  const exported = await service.exportReport(ACTOR, { exportFormat: 'CSV' });
  assert.equal(exported.format, 'CSV');
  assert.equal(exported.report.mrrInr, 5900);

  const emptyService = new SuperadminAnalyticsBillingReportsService(
    new SuperadminAnalyticsBillingReportsReadRepository({
      isInitialized: true,
      async query(sql: string) {
        if (sql.includes('paid_minor')) {
          return [{ paid_minor: '0', total_minor: '0' }];
        }
        if (sql.includes('COUNT(*)::int AS total_count')) {
          return [{ total_count: 0 }];
        }
        return [];
      },
    } as never),
  );
  const emptyReport = await emptyService.getReport(ACTOR);
  assert.equal(emptyReport.collectionEfficiencyPercent, 0);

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

test('analytics-billing-reports RAG mapper formats compact markdown', () => {
  const rag = SuperadminAnalyticsBillingReportsRagMapper.toRagDocument({
    mrrInr: 5900,
    arrInr: 70800,
    paidMinor: '590000',
    totalMinor: '1180000',
    currency: 'INR',
    collectionEfficiencyPercent: 50,
    generatedAt: '2026-06-01T00:00:00.000Z',
    kpis: {
      totalRevenueMinor: 590000,
      mrrMinor: 590000,
      yrrMinor: 7080000,
      pendingInvoicesCount: 0,
      pendingAmountMinor: 0,
      failedPaymentsCount: 0,
      failedAmountMinor: 0,
      refundsCount: 0,
      refundAmountMinor: 0,
      planWiseIncome: [],
    },
    revenueTrend: [],
    items: [],
    totalCount: 0,
    filterOptions: {
      libraries: [],
      branches: [],
      plans: [],
      paymentStatuses: [],
      admins: [],
    },
  });
  assert.equal(rag.format, 'rag');
  assert.ok(rag.document.includes('# Superadmin Billing Analytics Report'));
  assert.ok(rag.document.includes('5900'));
});
