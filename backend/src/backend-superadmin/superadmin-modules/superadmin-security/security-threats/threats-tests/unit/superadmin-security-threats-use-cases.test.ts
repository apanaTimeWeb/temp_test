// RESPONSIBILITY: Behavioral unit tests for superadmin-security-threats.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.threats.view', 'superadmin.security.threats.create'],
} as const;

test('security-threats reports and lists threats', async () => {
  const service = new SuperadminSecurityThreatsService();
  service.seed([]);

  const reported = await service.report(SUPERADMIN_ACTOR, {
    severity: 'HIGH',
    sourceIp: '203.0.113.42',
    description: 'Credential stuffing burst detected on login endpoint',
  });
  assert.equal(reported.status, 'OPEN');
  assert.equal((await service.list(SUPERADMIN_ACTOR)).total, 1);
});

test('security-threats rejects invalid IP and unauthorized actor', async () => {
  const service = new SuperadminSecurityThreatsService();
  service.seed([]);

  await assert.rejects(
    () =>
      service.report(SUPERADMIN_ACTOR, {
        severity: 'HIGH',
        sourceIp: 'not-an-ip',
        description: 'Invalid source IP test',
      }),
    /valid IPv4 or IPv6/i,
  );

  await assert.rejects(
    () =>
      service.list({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('security-threats fails closed when DataSource is uninitialized and repository is unseeded', async () => {
  const service = new SuperadminSecurityThreatsService();
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});
