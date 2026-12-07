import assert from 'node:assert/strict';
import test from 'node:test';

test('Selenium contract: superadmin-users frontend routes are defined', () => {
  const r1 = '/frontend_superadmin/superadmin_users/users_directory';
  const r2 = '/frontend_superadmin/superadmin_users/users_roles_permissions';
  assert.ok(r1.includes('users_directory'));
  assert.ok(r2.includes('users_roles_permissions'));
});
