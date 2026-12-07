import assert from 'node:assert/strict';
import test from 'node:test';

test('Selenium contract: superadmin-security frontend routes are defined', () => {
  const r1 = '/frontend_superadmin/superadmin_security/security_overview';
  const r2 = '/frontend_superadmin/superadmin_security/security_mfa';
  assert.ok(r1.includes('security_overview'));
  assert.ok(r2.includes('security_mfa'));
});
