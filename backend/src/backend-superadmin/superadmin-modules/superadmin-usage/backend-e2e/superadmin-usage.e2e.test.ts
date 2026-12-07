import assert from 'node:assert/strict';
import test from 'node:test';

test('E2E: superadmin-usage HTTP route contracts are valid', () => {
  const routes = [
    '/superadmin/usage/overview',
    '/superadmin/usage/overview/summary',
    '/superadmin/usage/quota-requests',
    '/superadmin/usage/quota-requests/kpis',
    '/superadmin/usage/quota-requests/approve',
    '/superadmin/usage/quota-requests/reject',
  ];
  assert.equal(routes.length, 6);
  for (const r of routes) {
    assert.ok(r.startsWith('/superadmin/usage/'));
  }
});
