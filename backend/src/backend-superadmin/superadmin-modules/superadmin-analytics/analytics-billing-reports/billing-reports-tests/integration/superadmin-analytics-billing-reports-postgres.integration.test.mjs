// RESPONSIBILITY: Read-only PostgreSQL integration verification of analytics-billing-reports SQL queries against migrated schema (Gate 5, Rule 101).
// FLOW: node --test -> superadmin-analytics-billing-reports-postgres.integration.test.mjs -> live local PostgreSQL (SELECT only)

import assert from 'node:assert/strict';
import test from 'node:test';
import pg from 'pg';

const DATABASE_URL = process.env.DATABASE_URL;

test('analytics-billing-reports read/analytics SQL executes cleanly against real migrated PostgreSQL (read-only)', async (t) => {
  if (!DATABASE_URL) {
    t.skip('DATABASE_URL not configured in environment');
    return;
  }

  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const {
      SuperadminAnalyticsBillingReportsReadRepository,
    } = await import(
      '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js'
    );
    const {
      SuperadminAnalyticsBillingReportsAnalyticsRepository,
    } = await import(
      '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-analytics.repository.js'
    );

    let queryChain = Promise.resolve();
    const adapter = {
      isInitialized: true,
      query(sql, params) {
        const next = queryChain.then(async () => {
          const result = await client.query(sql, params);
          return result.rows;
        });
        queryChain = next.catch(() => undefined);
        return next;
      },
    };

    const readRepo = new SuperadminAnalyticsBillingReportsReadRepository(adapter);
    const analyticsRepo = new SuperadminAnalyticsBillingReportsAnalyticsRepository(adapter);

    const [totals, breakdown, ledger, options] = await Promise.all([
      readRepo.getInvoiceTotals({}),
      analyticsRepo.getKpiAndBreakdown({ searchQuery: '50%_escape_test', status: 'ACTIVE' }),
      readRepo.getInvoiceItemsAndCount({ page: 1, limit: 10, sortBy: 'amountMinor', sortOrder: 'asc' }),
      analyticsRepo.getFilterOptions(),
    ]);

    assert.equal(typeof totals.paidMinor, 'string');
    assert.equal(typeof totals.totalMinor, 'string');
    assert.ok(Array.isArray(breakdown.revenueTrend));
    assert.ok(Array.isArray(breakdown.kpis.planWiseIncome));
    assert.ok(Array.isArray(ledger.items));
    assert.equal(typeof ledger.totalCount, 'number');
    assert.ok(Array.isArray(options.libraries));
    assert.ok(Array.isArray(options.plans));
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
