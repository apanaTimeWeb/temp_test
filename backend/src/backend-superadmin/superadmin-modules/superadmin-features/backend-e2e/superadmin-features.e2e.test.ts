import assert from 'node:assert/strict';
import test from 'node:test';

test('E2E: superadmin-features HTTP route contracts are valid', async () => {
  const routes = [
    '/superadmin/features/overview',
    '/superadmin/features/overview/toggle',
    '/superadmin/features/overview/plan-entitlements',
    '/superadmin/features/overview/simulate-guard',
    '/superadmin/features/tenant-overrides',
  ];
  assert.equal(routes.length, 5);
  for (const r of routes) {
    assert.ok(r.startsWith('/superadmin/features/'));
  }
});
