// RESPONSIBILITY: Behavioral unit tests for superadmin-security-login-security.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityLoginSecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.login.view', 'superadmin.security.login.update'],
} as const;

test('security-login-security validates, updates, and retrieves persisted policy bounds', async () => {
  const service = new SuperadminSecurityLoginSecurityService();
  service.seed(null);

  const updated = await service.updatePolicy(SUPERADMIN_ACTOR, {
    maxFailed: 3,
    lockDuration: 60,
    sessionTimeout: 240,
    forceLogout: true,
  });
  assert.equal(updated.maxFailed, 3);

  const fetched = await service.getPolicy(SUPERADMIN_ACTOR);
  assert.equal(fetched.maxFailed, 3);
  assert.equal(fetched.sessionTimeout, 240);

  await assert.rejects(
    () =>
      service.updatePolicy(SUPERADMIN_ACTOR, {
        maxFailed: 25,
        lockDuration: 60,
        sessionTimeout: 240,
        forceLogout: true,
      }),
    /too_big|VALIDATION_FAILED|BadRequest/i,
  );
});

test('security-login-security throws not-found when no policy is configured and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSecurityLoginSecurityService();
  emptyService.seed(null);
  await assert.rejects(() => emptyService.getPolicy(SUPERADMIN_ACTOR), /No login security policy/i);

  const unseededService = new SuperadminSecurityLoginSecurityService();
  await assert.rejects(() => unseededService.getPolicy(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-login-security rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityLoginSecurityService();
  service.seed(null);
  await assert.rejects(
    () =>
      service.getPolicy({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});
