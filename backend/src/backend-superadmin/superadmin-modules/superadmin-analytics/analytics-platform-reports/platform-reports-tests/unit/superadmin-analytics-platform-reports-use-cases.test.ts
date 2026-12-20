// RESPONSIBILITY: Unit test verifying analytics-platform-reports empty-dataset retention metrics via real harness (replaces fake fallback assertion).
// FLOW: node --test -> superadmin-analytics-platform-reports-use-cases.test.ts -> harness

import assert from 'node:assert/strict';
import test from 'node:test';

import { createAnalyticsPlatformReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-tests/harness/analytics-platform-reports.harness.js';
import { ANALYTICS_PLATFORM_REPORTS_SEED_DATA } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-tests/harness/analytics-platform-reports.seed.js';

test('analytics-platform-reports returns platform KPIs for empty DB dataset with authz', async () => {
  const harness = createAnalyticsPlatformReportsHarness({ mode: 'EMPTY' });
  const res = await harness.service.getReport({
    actorId: ANALYTICS_PLATFORM_REPORTS_SEED_DATA.actorId,
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.analytics.view'],
  });
  assert.equal(res.netRetentionPercent, 100);
  assert.equal(res.kpis.growthRate, 0);
  assert.equal(res.kpis.totalLibraries, 0);
});
