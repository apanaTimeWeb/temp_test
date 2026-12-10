// RESPONSIBILITY: Superadmin module artifact for superadmin-analytics-platform-reports-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';

test('analytics-platform-reports returns platform KPIs with authz', async () => {
  const service = new SuperadminAnalyticsPlatformReportsService();
  const res = await service.getReport({
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.analytics.view'],
  });
  assert.ok(res.netRetentionPercent >= 100);
});
