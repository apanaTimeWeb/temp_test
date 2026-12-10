// RESPONSIBILITY: Superadmin module artifact for superadmin-security-threats-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';

test('security-threats reports and lists threats', async () => {
  const service = new SuperadminSecurityThreatsService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.security.threats.view', 'superadmin.security.threats.create'],
  };

  const reported = await service.report(actor, {
    severity: 'HIGH',
    sourceIp: '203.0.113.42',
    description: 'Credential stuffing burst detected on login endpoint',
  });
  assert.equal(reported.status, 'OPEN');
  assert.equal((await service.list(actor)).total, 1);
});
