// RESPONSIBILITY: Read-only PostgreSQL integration verification of analytics-platform-reports SQL queries against real migrated schema (Gate 5, Rule 101).
// FLOW: node --test -> superadmin-analytics-platform-reports-postgres.integration.test.mjs -> live local PostgreSQL (SELECT only)

import assert from 'node:assert/strict';
import test from 'node:test';
import pg from 'pg';

const DATABASE_URL = process.env.DATABASE_URL;

test('analytics-platform-reports read/analytics SQL executes cleanly against real migrated PostgreSQL (read-only)', async (t) => {
  if (!DATABASE_URL) {
    t.skip('DATABASE_URL not configured in environment');
    return;
  }

  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const {
      SuperadminAnalyticsPlatformReportsReadRepository,
    } = await import(
      '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js'
    );
    const {
      SuperadminAnalyticsPlatformReportsAnalyticsRepository,
    } = await import(
      '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-analytics.repository.js'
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

    const readRepo = new SuperadminAnalyticsPlatformReportsReadRepository(adapter);
    const analyticsRepo = new SuperadminAnalyticsPlatformReportsAnalyticsRepository(adapter);

    const counts = await readRepo.getLibraryLifecycleCounts({});
    const breakdown = await analyticsRepo.getKpiAndBreakdown({ searchQuery: '50%_escape', status: 'ACTIVE' });
    const ledger = await readRepo.getLibraryItemsAndCount({ page: 1, limit: 10, sortBy: 'libraryName', sortOrder: 'asc' });
    const options = await analyticsRepo.getFilterOptions();

    assert.ok(counts.totalCount >= 0);
    assert.ok(Array.isArray(breakdown.growthTimeline));
    assert.ok(Array.isArray(breakdown.statusDistribution));
    assert.ok(Array.isArray(ledger.items));
    assert.equal(typeof ledger.totalCount, 'number');
    assert.ok(Array.isArray(options.libraries));
    assert.ok(Array.isArray(options.plans));
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
