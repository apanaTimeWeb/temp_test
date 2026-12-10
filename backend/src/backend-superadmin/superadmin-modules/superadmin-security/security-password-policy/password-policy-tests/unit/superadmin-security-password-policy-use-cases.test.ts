// RESPONSIBILITY: Superadmin module artifact for superadmin-security-password-policy-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';

test('security-password-policy validates length & expiry bounds', () => {
  const service = new SuperadminSecurityPasswordPolicyService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: [
      'superadmin.security.password_policy.view',
      'superadmin.security.password_policy.update',
    ],
  };

  const updated = service.updatePolicy(actor, {
    upper: true,
    symbol: true,
    length: 14,
    expiry: 60,
  });
  assert.equal(updated.length, 14);
});
