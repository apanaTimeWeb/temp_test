import assert from 'node:assert/strict';
import test from 'node:test';
import { PublicAuthSignInService } from '../../sign-in-services/public-auth-sign-in.service.ts';

test('auth-sign-in verifies password, enforces authoritative role assignment, and records attempts', () => {
  const service = new PublicAuthSignInService();
  service.seedUser({
    id: 'usr-1',
    email: 'owner@takshila.org',
    displayName: 'Aarav Mehta',
    passwordHash: PublicAuthSignInService.hashPassword('Secret123'),
    status: 'ACTIVE',
    assignedRoles: ['superadmin', 'admin'],
  });

  const ok = service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }, 'idem-1');
  assert.equal(ok.success, true);
  assert.equal(ok.data.role, 'superadmin');

  assert.throws(
    () => service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'manager' }),
    /ROLE_NOT_ASSIGNED/,
  );
  assert.throws(
    () => service.login({ email: 'owner@takshila.org', password: 'WrongPassword1', role: 'superadmin' }),
    /INVALID_CREDENTIALS/,
  );
  assert.equal(service.getAttempts().length, 3);
});
