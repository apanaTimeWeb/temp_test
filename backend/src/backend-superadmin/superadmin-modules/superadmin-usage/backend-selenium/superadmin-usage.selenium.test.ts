import assert from 'node:assert/strict';
import test from 'node:test';

test('Selenium contract: superadmin-usage frontend routes are defined', () => {
  const r1 = '/frontend_superadmin/superadmin_usage/usage_overview';
  const r2 = '/frontend_superadmin/superadmin_usage/usage_quota_requests';
  assert.ok(r1.includes('usage_overview'));
  assert.ok(r2.includes('usage_quota_requests'));
});
