// RESPONSIBILITY: Superadmin module artifact for superadmin-security-mfa-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

test('security-mfa updates allowed methods and enforcement flags', () => {
  const service = new SuperadminSecurityMfaService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.security.mfa.view', 'superadmin.security.mfa.update'],
  };

  const updated = service.updatePolicy(actor, {
    enforcedForSuperadmin: true,
    enforcedForLibraryAdmin: true,
    allowedMethods: ['TOTP', 'WEBAUTHN'],
    graceLogins: 0,
  });
  assert.equal(updated.enforcedForLibraryAdmin, true);
});
