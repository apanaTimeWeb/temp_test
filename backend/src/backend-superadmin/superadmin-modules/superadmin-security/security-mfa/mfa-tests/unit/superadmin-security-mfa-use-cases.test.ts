// RESPONSIBILITY: Behavioral unit tests for superadmin-security-mfa.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.mfa.view', 'superadmin.security.mfa.update'],
} as const;

test('security-mfa updates, retrieves, and validates allowed methods and graceLogins bounds', async () => {
  const service = new SuperadminSecurityMfaService();
  service.seed(null);

  const updated = await service.updatePolicy(SUPERADMIN_ACTOR, {
    enforcedForSuperadmin: true,
    enforcedForLibraryAdmin: true,
    allowedMethods: ['TOTP', 'WEBAUTHN'],
    graceLogins: 0,
  });
  assert.equal(updated.enforcedForLibraryAdmin, true);

  const fetched = await service.getPolicy(SUPERADMIN_ACTOR);
  assert.deepEqual(fetched.allowedMethods, ['TOTP', 'WEBAUTHN']);

  await assert.rejects(
    () =>
      service.updatePolicy(SUPERADMIN_ACTOR, {
        enforcedForSuperadmin: true,
        enforcedForLibraryAdmin: false,
        allowedMethods: [],
        graceLogins: 10,
      }),
    /too_small|too_big|VALIDATION_FAILED/i,
  );
});

test('security-mfa throws not-found when no policy exists and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSecurityMfaService();
  emptyService.seed(null);
  await assert.rejects(() => emptyService.getPolicy(SUPERADMIN_ACTOR), /No MFA policy/i);

  const unseededService = new SuperadminSecurityMfaService();
  await assert.rejects(() => unseededService.getPolicy(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-mfa rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityMfaService();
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
