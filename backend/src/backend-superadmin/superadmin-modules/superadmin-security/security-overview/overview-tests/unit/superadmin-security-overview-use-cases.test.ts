// RESPONSIBILITY: Superadmin module artifact for superadmin-security-overview-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';

test('security-overview returns posture and enforces superadmin permission', () => {
  const service = new SuperadminSecurityOverviewService();
  const posture = service.getPosture({
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.security.overview.view'],
  });
  assert.equal(posture.securityScore, 94);
  assert.ok(posture.mfaEnforcedRoles.includes('SUPERADMIN'));

  assert.throws(
    () =>
      service.getPosture({
        actorId: 'superadmin-1',
        roleId: 'MEMBER',
        permissions: ['superadmin.security.overview.view'],
      }),
    /FORBIDDEN/,
  );
});
