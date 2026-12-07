import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminAnalyticsPlatformReportsService } from '../../platform-reports-services/superadmin-analytics-platform-reports.service.ts';

test('analytics-platform-reports returns platform KPIs with authz', () => {
  const service = new SuperadminAnalyticsPlatformReportsService();
  const res = service.getReport({
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.analytics.view'],
  });
  assert.ok(res.netRetentionPercent > 100);
});
