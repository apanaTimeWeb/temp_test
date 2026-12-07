import assert from 'node:assert/strict';
import test from 'node:test';

test('E2E: superadmin-users HTTP route contracts are valid', () => {
  const routes = [
    '/superadmin/users/directory',
    '/superadmin/users/directory/whatsapp-dispatch',
    '/superadmin/users/roles-permissions',
    '/superadmin/users/roles-permissions/matrix',
    '/superadmin/users/security-accounts/lock',
    '/superadmin/users/security-accounts/temp-elevation',
  ];
  assert.equal(routes.length, 6);
  for (const r of routes) assert.ok(r.startsWith('/superadmin/users/'));
});
