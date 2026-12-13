// RESPONSIBILITY: Behavioral unit tests for superadmin-security-password-policy.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: [
    'superadmin.security.password_policy.view',
    'superadmin.security.password_policy.update',
  ],
} as const;

test('security-password-policy validates length & expiry bounds and persists policy', async () => {
  const service = new SuperadminSecurityPasswordPolicyService();
  service.seed(null);

  const updated = await service.updatePolicy(SUPERADMIN_ACTOR, {
    upper: true,
    symbol: true,
    length: 14,
    expiry: 60,
  });
  assert.equal(updated.length, 14);

  const fetched = await service.getPolicy(SUPERADMIN_ACTOR);
  assert.equal(fetched.length, 14);
  assert.equal(fetched.expiry, 60);

  await assert.rejects(
    () =>
      service.updatePolicy(SUPERADMIN_ACTOR, {
        upper: true,
        symbol: true,
        length: 4,
        expiry: 60,
      }),
    /too_small|VALIDATION_FAILED/i,
  );
});

test('security-password-policy throws not-found when no policy exists and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSecurityPasswordPolicyService();
  emptyService.seed(null);
  await assert.rejects(() => emptyService.getPolicy(SUPERADMIN_ACTOR), /No password policy/i);

  const unseededService = new SuperadminSecurityPasswordPolicyService();
  await assert.rejects(() => unseededService.getPolicy(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-password-policy rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityPasswordPolicyService();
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
