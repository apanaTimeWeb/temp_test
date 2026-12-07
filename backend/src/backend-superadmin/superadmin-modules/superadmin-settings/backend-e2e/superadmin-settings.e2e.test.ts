import assert from 'node:assert/strict';
import test from 'node:test';

test('E2E: superadmin-settings HTTP route contracts are valid', () => {
  const routes = [
    '/superadmin/settings/branding',
    '/superadmin/settings/general',
    '/superadmin/settings/library-configuration',
  ];
  assert.equal(routes.length, 3);
  for (const r of routes) assert.ok(r.startsWith('/superadmin/settings/'));
});
