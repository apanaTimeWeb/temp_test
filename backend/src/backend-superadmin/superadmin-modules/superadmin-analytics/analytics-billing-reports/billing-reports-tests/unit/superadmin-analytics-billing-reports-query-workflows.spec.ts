// RESPONSIBILITY: Behavioral unit tests for analytics-billing-reports queries, analytics, filters, security, RAG mapper, and 8-state catalog (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-billing-reports-query-workflows.spec.ts -> Service | ReadRepo | AnalyticsRepo | Mapper | RagMapper

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  escapeLikePattern,
  normalizeAuditIpAddress,
  resolveDateBounds,
  resolvePaginationBounds,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-domain/superadmin-analytics-billing-reports.domain.js';
import {
  SuperadminAnalyticsBillingReportsInternalException,
  SuperadminAnalyticsBillingReportsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';
import {
  buildBillingInvoiceFilterPredicate,
  resolveBillingSortExpression,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-mappers/superadmin-analytics-billing-reports-filter.mapper.js';
import { mapInvoiceItemRows } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-mappers/superadmin-analytics-billing-reports.mapper.js';
import { SuperadminAnalyticsBillingReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-mappers/superadmin-analytics-billing-reports-rag.mapper.js';
import { SuperadminAnalyticsBillingReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-analytics.repository.js';
import { SuperadminAnalyticsBillingReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';
import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-tests/fixtures/superadmin-analytics-billing-reports-mock-scenarios.js';
import { createAnalyticsBillingReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-tests/harness/analytics-billing-reports.harness.js';
import { ANALYTICS_BILLING_REPORTS_SEED_DATA } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-tests/harness/analytics-billing-reports.seed.js';

const ACTOR = {
  actorId: ANALYTICS_BILLING_REPORTS_SEED_DATA.actorId,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
} as const;

test('read repository queries amount_minor/payment_status and sanitizes DB errors', async () => {
  const queries: Array<{ sql: string; params: unknown[] }> = [];
  const repo = new SuperadminAnalyticsBillingReportsReadRepository({
    isInitialized: true,
    async query(sql: string, params: unknown[]) {
      queries.push({ sql, params });
      return [{ paid_minor: '500000', total_minor: '1000000' }];
    },
  } as never);

  const totals = await repo.getInvoiceTotals({
    libraryId: ANALYTICS_BILLING_REPORTS_SEED_DATA.libraryId,
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-12-31T23:59:59.000Z',
  });
  assert.equal(totals.paidMinor, '500000');
  assert.equal(totals.totalMinor, '1000000');
  assert.ok(queries[0].sql.includes('superadmin_billing_invoices_records'));
  assert.ok(queries[0].sql.includes('paid_minor'));
  assert.ok(queries[0].sql.includes('total_minor'));
  assert.deepEqual(queries[0].params, [
    ANALYTICS_BILLING_REPORTS_SEED_DATA.libraryId,
    '2026-01-01T00:00:00.000Z',
    '2026-12-31T23:59:59.000Z',
  ]);

  const failing = createAnalyticsBillingReportsHarness({ mode: 'FAIL_QUERY' });
  await assert.rejects(
    () => failing.service.getReport(ACTOR),
    (err: unknown) => {
      assert.ok(err instanceof SuperadminAnalyticsBillingReportsInternalException);
      assert.ok(!err.message.includes('SECRET_INTERNAL_PG_ERROR_DO_NOT_LEAK'));
      return true;
    },
  );
});

test('service computes BIGINT metrics, fails fast on missing repos, invalid/inverted dates, and RBAC denial', async () => {
  const active = createAnalyticsBillingReportsHarness({ mode: 'ACTIVE' });
  const report = await active.service.getReport(ACTOR);
  assert.equal(report.mrrInr, 1999);
  assert.equal(report.arrInr, 23988);
  assert.equal(report.kpis.totalRevenueMinor, 590000);
  assert.equal(report.kpis.mrrMinor, 199900);
  assert.equal(report.kpis.yrrMinor, 2398800);
  assert.equal(report.collectionEfficiencyPercent, 50);
  assert.equal(report.currency, 'INR');
  assert.equal(report.page, 1);
  assert.equal(report.limit, 10);
  assert.equal(report.totalPages, 1);
  assert.equal(report.hasNextPage, false);
  assert.equal(report.hasPrevPage, false);
  assert.equal(report.items[0].billingCycle, 'QUARTERLY');

  const empty = createAnalyticsBillingReportsHarness({ mode: 'EMPTY' });
  const emptyReport = await empty.service.getReport(ACTOR);
  assert.equal(emptyReport.collectionEfficiencyPercent, 0);
  assert.equal(emptyReport.totalCount, 0);
  assert.deepEqual(emptyReport.items, []);

  const uninitService = new SuperadminAnalyticsBillingReportsService();
  await assert.rejects(
    () => uninitService.getReport(ACTOR),
    (err: unknown) => err instanceof SuperadminAnalyticsBillingReportsInternalException,
  );

  await assert.rejects(
    () => active.service.getReport(ACTOR, { startDate: '2026-12-31T00:00:00.000Z', endDate: '2026-01-01T00:00:00.000Z' }),
    (err: unknown) => err instanceof SuperadminAnalyticsBillingReportsValidationException,
  );
  await assert.rejects(
    () => active.service.getReport(ACTOR, { startDate: 'not-a-date' }),
    (err: unknown) => err instanceof SuperadminAnalyticsBillingReportsValidationException,
  );
  await assert.rejects(
    () => active.service.getReport(ACTOR, { endDate: 'bad-timestamp' }),
    (err: unknown) => err instanceof SuperadminAnalyticsBillingReportsValidationException,
  );
  await assert.rejects(
    () => active.service.getReport({ actorId: 'a', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});

test('filter predicate escapes ILIKE wildcards, avoids deleted library coercion, and guards sortBy prototype keys', () => {
  assert.equal(escapeLikePattern('100%_test\\x'), '100\\%\\_test\\\\x');
  const { whereClause, params } = buildBillingInvoiceFilterPredicate({
    searchQuery: '50%_off',
    status: 'ACTIVE',
  });
  assert.equal(params[5], '%50\\%\\_off%');
  assert.ok(whereClause.includes("ESCAPE '\\'"));
  assert.ok(whereClause.includes("i.invoice_date"), 'date filter must evaluate real i.invoice_date before fallback');
  assert.ok(whereClause.includes("COALESCE(i.method, 'INVOICE') ILIKE $6::text ESCAPE '\\'"));
  assert.ok(whereClause.includes('UPPER(l.status) = UPPER($8::text)'));
  assert.ok(!whereClause.includes("COALESCE(l.status, 'ACTIVE')"));

  assert.ok(resolveBillingSortExpression('constructor').includes('i.invoice_date'));
  assert.ok(resolveBillingSortExpression('toString').includes('i.invoice_date'));
  assert.equal(resolveBillingSortExpression('amountMinor'), 'ROUND(COALESCE(i.amount, 0) * 100)::bigint');

  const mapped = mapInvoiceItemRows([
    {
      id: '33333333-3333-4333-8333-333333333333',
      invoice_date: null,
      due_date: null,
      payment_status: 'PAID',
      billing_cycle: 'HALF_YEARLY',
    },
    {
      id: '44444444-4444-4444-8444-444444444444',
      invoice_date: '2026-12-11',
      due_date: '2026-12-26',
      payment_status: 'PENDING',
      billing_cycle: 'Annual',
    },
    {
      id: '55555555-5555-5555-8555-555555555555',
      invoice_date: 'not-a-real-date',
      due_date: null,
      payment_status: 'FAILED',
      billing_cycle: 'Monthly',
    },
  ]);
  assert.equal(mapped[0].invoiceDate, '');
  assert.equal(mapped[0].billingCycle, 'QUARTERLY');
  assert.equal(mapped[1].invoiceDate, '2026-12-11');
  assert.equal(mapped[1].billingCycle, 'YEARLY');
  assert.equal(mapped[2].invoiceDate, '');
  assert.equal(mapped[2].billingCycle, 'MONTHLY');
});

test('domain helpers clamp pagination, sanitize IP, and resolve UTC date presets', () => {
  assert.deepEqual(resolvePaginationBounds(Number.NaN, 500), { page: 1, limit: 100, offset: 0 });
  assert.deepEqual(resolvePaginationBounds(-3, 0), { page: 1, limit: 1, offset: 0 });
  assert.equal(normalizeAuditIpAddress('127.0.0.1'), '127.0.0.1');
  assert.equal(normalizeAuditIpAddress('not-an-ip'), null);
  const fixedNow = new Date('2026-06-15T12:00:00.000Z');
  assert.deepEqual(resolveDateBounds({ dateRange: 'today' }, fixedNow), {
    startDate: '2026-06-15T00:00:00.000Z',
    endDate: '2026-06-15T12:00:00.000Z',
  });
});

test('RAG mapper outputs KPIs and plan breakdown and 8-state mock catalog covers all canonical states', () => {
  const activeOverview = SUPERADMIN_ANALYTICS_BILLING_REPORTS_MOCK_SCENARIOS.ACTIVE.data;
  assert.ok(activeOverview);
  const rag = SuperadminAnalyticsBillingReportsRagMapper.toRagDocument(activeOverview);
  assert.equal(rag.format, 'rag');
  assert.ok(rag.document.includes('# Superadmin Billing Analytics Report'));
  assert.ok(rag.document.includes('Pending Invoices:'));
  assert.ok(rag.document.includes('Growth:'));

  const expectedKeys = [
    'ACTIVE',
    'EMPTY',
    'UNAUTHORIZED',
    'FORBIDDEN',
    'NOT_FOUND',
    'VALIDATION_ERROR',
    'SERVER_500',
    'TIMEOUT',
  ] as const;
  for (const key of expectedKeys) {
    assert.ok(key in SUPERADMIN_ANALYTICS_BILLING_REPORTS_MOCK_SCENARIOS, `Missing scenario ${key}`);
  }
});

test('billing analytics repository guards MRR query to INR and unexpired active/trial subscriptions and excludes failed from pending trend', async () => {
  const captured: Array<{ sql: string }> = [];
  const repo = new SuperadminAnalyticsBillingReportsAnalyticsRepository({
    isInitialized: true,
    async query(sql: string) {
      captured.push({ sql });
      if (sql.includes('AS mrr_minor')) return [{ mrr_minor: '99900' }];
      if (sql.includes('AS paid_minor')) return [{ paid_minor: '0', total_minor: '0', primary_currency: 'INR' }];
      return [];
    },
  } as never);
  const res = await repo.getKpiAndBreakdown({});
  assert.equal(res.kpis.mrrMinor, 99900);
  const mrrSql = captured.find((c) => c.sql.includes('AS mrr_minor'))?.sql ?? '';
  assert.ok(mrrSql.includes("UPPER(COALESCE(NULLIF(BTRIM(s.currency), ''), 'INR')) = 'INR'"));
  assert.ok(mrrSql.includes("WHEN 'QUARTERLY' THEN"));
  assert.ok(mrrSql.includes('s.expires_at > NOW()'));
  const trendSql = captured.find((c) => c.sql.includes('AS collected_minor'))?.sql ?? '';
  assert.ok(trendSql.includes("IN ('PENDING', 'OVERDUE', 'PARTIALLY PAID')"));
  assert.ok(!trendSql.includes("<> 'PAID'"));
});
