// RESPONSIBILITY: Behavioral unit tests for superadmin-security-overview.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-mappers/superadmin-security-overview-rag.mapper.js';
import {
  SuperadminSecurityOverviewService,
  type SecurityOverviewRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.overview.view'],
} as const;

function createRepoDouble(): SecurityOverviewRepositoryPort {
  return {
    async getPostureAsync() {
      return {
        securityScore: 90,
        activeSessionsCount: 12,
        blockedIpsCount: 3,
        activeThreatsCount: 1,
        failedLoginsCount: 4,
        threatEvents: [],
        mfaEnforcedRoles: ['SUPERADMIN', 'ADMIN'],
        generatedAt: '2026-12-16T00:00:00.000Z',
      };
    },
    async listLibrariesAsync() {
      return [{ id: '11111111-1111-4111-8111-111111111111', code: 'LIB-A', name: 'Central', status: 'ACTIVE' }];
    },
    async runIsolationProbeAsync(input) {
      return {
        status: input.sourceLibraryId !== input.targetLibraryId ? 403 : 200,
        code: input.sourceLibraryId !== input.targetLibraryId ? 'HTTP_403_TENANT_BOUNDARY_FORBIDDEN' : 'HTTP_200_AUTHORIZED_SAME_TENANT',
        message: 'Verified',
        blocked: input.sourceLibraryId !== input.targetLibraryId,
        timestamp: '2026-12-16T00:00:00.000Z',
      };
    },
    async listAdminAccountsAsync() {
      return [{ id: 'adm-1', email: 'owner@lib.test', name: 'Owner', role: 'Admin', branch: 'HQ' }];
    },
    async startImpersonationSessionAsync(_meta, input) {
      return {
        sessionId: 'sess-1',
        targetEmail: input.targetEmail,
        durationMinutes: input.durationMinutes,
        readOnly: input.readOnly,
        expiresAt: '2026-12-16T00:15:00.000Z',
        loggedAt: '2026-12-16T00:00:00.000Z',
      };
    },
  };
}

test('security-overview computes posture, executes isolation probe & impersonation, and enforces superadmin permission', async () => {
  const service = new SuperadminSecurityOverviewService(createRepoDouble());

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

  const probe = await service.runIsolationProbe(SUPERADMIN_ACTOR, {
    sourceLibraryId: '11111111-1111-4111-8111-111111111111',
    targetLibraryId: '22222222-2222-4222-8222-222222222222',
    endpoint: '/api/v1/books',
  });
  assert.equal(probe.data.blocked, true);

  const imp = await service.startImpersonationSession(SUPERADMIN_ACTOR, {
    targetEmail: 'owner@lib.test',
    durationMinutes: 15,
    readOnly: true,
    reason: 'Auditing tenant ledger entry',
  });
  assert.equal(imp.data.sessionId, 'sess-1');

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

test('security-overview fails closed when DataSource is uninitialized', async () => {
  const service = new SuperadminSecurityOverviewService();
  await assert.rejects(() => service.getPosture(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});
