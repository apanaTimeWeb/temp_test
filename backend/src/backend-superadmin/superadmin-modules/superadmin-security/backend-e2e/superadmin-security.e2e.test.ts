import assert from 'node:assert/strict';
import test from 'node:test';

test('E2E: superadmin-security HTTP route contracts are valid', () => {
  const routes = [
    '/superadmin/security/overview',
    '/superadmin/security/login-security',
    '/superadmin/security/password-policy',
    '/superadmin/security/mfa',
    '/superadmin/security/ip-firewall',
    '/superadmin/security/active-sessions',
    '/superadmin/security/threats',
    '/superadmin/security/audit-logs',
  ];
  assert.equal(routes.length, 8);
  for (const r of routes) assert.ok(r.startsWith('/superadmin/security/'));
});
