// RESPONSIBILITY: Superadmin module artifact for superadmin-security-login-security-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityLoginSecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

test('security-login-security validates and updates policy bounds', () => {
  const service = new SuperadminSecurityLoginSecurityService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.security.login.view', 'superadmin.security.login.update'],
  };

  const updated = service.updatePolicy(actor, {
    maxFailed: 3,
    lockDuration: 60,
    sessionTimeout: 240,
    forceLogout: true,
  });
  assert.equal(updated.maxFailed, 3);
  assert.throws(
    () =>
      service.updatePolicy(actor, {
        maxFailed: 25,
        lockDuration: 60,
        sessionTimeout: 240,
        forceLogout: true,
      }),
    /too_big|BadRequest/i,
  );
});
