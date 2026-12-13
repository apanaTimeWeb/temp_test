// RESPONSIBILITY: Behavioral unit tests for superadmin-security-overview.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-mappers/superadmin-security-overview-rag.mapper.js';
import { SuperadminSecurityOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.overview.view'],
} as const;

test('security-overview computes posture from repository metrics and enforces superadmin permission', async () => {
  const service = new SuperadminSecurityOverviewService();
  service.seed({
    activeSessionsCount: 12,
    blockedIpsCount: 3,
    activeThreatsCount: 1,
    enforcedForSuperadmin: true,
    enforcedForLibraryAdmin: true,
  });

  const posture = await service.getPosture(SUPERADMIN_ACTOR);
  assert.equal(posture.securityScore, 90);
  assert.equal(posture.activeSessionsCount, 12);
  assert.equal(posture.blockedIpsCount, 3);
  assert.equal(posture.activeThreatsCount, 1);
  assert.ok(posture.mfaEnforcedRoles.includes('SUPERADMIN'));

  const rag = SuperadminSecurityOverviewRagMapper.toRagDocument([
    posture as unknown as Record<string, unknown>,
  ]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.module, 'superadmin-security-overview');

  await assert.rejects(
    () =>
      service.getPosture({
        actorId: 'superadmin-1',
        roleId: 'MEMBER',
        permissions: ['superadmin.security.overview.view'],
      }),
    /FORBIDDEN/,
  );
});

test('security-overview fails closed when DataSource is uninitialized and repository is unseeded', async () => {
  const service = new SuperadminSecurityOverviewService();
  await assert.rejects(() => service.getPosture(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});
