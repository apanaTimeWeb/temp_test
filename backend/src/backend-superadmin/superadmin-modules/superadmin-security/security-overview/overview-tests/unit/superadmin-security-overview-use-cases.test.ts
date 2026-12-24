// RESPONSIBILITY: Behavioral unit tests for superadmin-security-overview (RAG sanitization, Rule 50 events, PG error map, DTO validation, 8-state mock catalog).
// FLOW: node --test -> SuperadminSecurityOverviewService / helpers / RAG mapper / DTOs / mock scenarios

import assert from 'node:assert/strict';
import test from 'node:test';
import { validateSync } from 'class-validator';

import { SUPERADMIN_SECURITY_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-constants/superadmin-security-overview-events.constants.js';
import { SuperadminSecurityOverviewImpersonationRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-dto/superadmin-security-overview-impersonation-request.dto.js';
import { SuperadminSecurityOverviewIsolationProbeRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-dto/superadmin-security-overview-isolation-probe-request.dto.js';
import {
  SuperadminSecurityOverviewConflictException,
  SuperadminSecurityOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-exceptions/superadmin-security-overview-exceptions.js';
import { SuperadminSecurityOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-mappers/superadmin-security-overview-rag.mapper.js';
import {
  appendOverviewAuditAndOutbox,
  mapOverviewPgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-helpers.js';
import {
  SuperadminSecurityOverviewService,
  type SecurityOverviewRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';
import {
  OVERVIEW_MOCK_ACTOR,
  OVERVIEW_MOCK_POSTURE,
  OVERVIEW_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-tests/fixtures/superadmin-security-overview-mock-scenarios.js';

function createRepoDouble(): SecurityOverviewRepositoryPort {
  return {
    async getPostureAsync() {
      return OVERVIEW_MOCK_POSTURE;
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
        timestamp: '2026-12-20T00:00:00.000Z',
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
        expiresAt: '2026-12-20T00:15:00.000Z',
        loggedAt: '2026-12-20T00:00:00.000Z',
      };
    },
  };
}

test('security-overview computes posture, executes isolation probe & impersonation, and enforces superadmin permission', async () => {
  const service = new SuperadminSecurityOverviewService(createRepoDouble());

  const posture = await service.getPosture(OVERVIEW_MOCK_ACTOR);
  assert.equal(posture.securityScore, 90);
  assert.equal(posture.activeSessionsCount, 12);
  assert.equal(posture.blockedIpsCount, 3);
  assert.equal(posture.activeThreatsCount, 1);
  assert.ok(posture.mfaEnforcedRoles.includes('SUPERADMIN'));

  const rag = SuperadminSecurityOverviewRagMapper.toRagDocument([
    { ...posture, generatedAt: '2026-12-20\n|injected' } as unknown as Record<string, unknown>,
  ]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.module, 'superadmin-security-overview');
  assert.ok(!rag.document.includes('|injected'));

  const probe = await service.runIsolationProbe(OVERVIEW_MOCK_ACTOR, {
    sourceLibraryId: '11111111-1111-4111-8111-111111111111',
    targetLibraryId: '22222222-2222-4222-8222-222222222222',
    endpoint: '/api/v1/books',
  });
  assert.equal(probe.data.blocked, true);

  const imp = await service.startImpersonationSession(OVERVIEW_MOCK_ACTOR, {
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
  await assert.rejects(() => service.getPosture(OVERVIEW_MOCK_ACTOR), /DataSource is not initialized/i);
});

test('security-overview helpers emit canonical Rule 50 events, cast resource_id, map PG errors, and validate class-validator DTOs', async () => {
  assert.throws(
    () => mapOverviewPgError({ code: '23505' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityOverviewConflictException,
  );
  assert.throws(
    () => mapOverviewPgError({ code: '22P02' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityOverviewValidationException,
  );

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  await appendOverviewAuditAndOutbox(
    {
      async query(sql, params) {
        captured.push({ sql, params });
        return [];
      },
    },
    'IMPERSONATION_STARTED',
    'ADMIN_IMPERSONATION',
    '00000000-0000-4000-8000-000000000099',
    {
      actorId: OVERVIEW_MOCK_ACTOR.actorId,
      roleId: OVERVIEW_MOCK_ACTOR.roleId,
      requestId: OVERVIEW_MOCK_ACTOR.requestId ?? '',
      ipAddress: OVERVIEW_MOCK_ACTOR.ipAddress ?? '',
    },
    { targetEmail: 'owner@lib.test' },
  );
  const auditInsert = captured.find((q) => q.sql.includes('public.audit_logs'));
  const outboxInsert = captured.find((q) => q.sql.includes('public.outbox_events'));
  assert.ok(auditInsert?.sql.includes('$6::text'));
  assert.equal(outboxInsert?.params?.[2], SUPERADMIN_SECURITY_OVERVIEW_EVENTS.IMPERSONATION_STARTED);

  const badProbe = new SuperadminSecurityOverviewIsolationProbeRequestDto();
  badProbe.sourceLibraryId = 'not-a-uuid';
  badProbe.targetLibraryId = 'also-bad';
  badProbe.endpoint = '/api/v1/books';
  assert.ok(validateSync(badProbe).length >= 2);

  const badImp = new SuperadminSecurityOverviewImpersonationRequestDto();
  badImp.targetEmail = 'not-email';
  badImp.durationMinutes = 99;
  badImp.readOnly = true;
  badImp.reason = 'short';
  assert.ok(validateSync(badImp).length >= 3);

  assert.equal(Object.keys(OVERVIEW_MOCK_SCENARIOS).length, 8);
});

test('security-overview unwraps nested driverError.code on PG constraint errors', () => {
  assert.throws(
    () => mapOverviewPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityOverviewConflictException,
  );
  assert.throws(
    () => mapOverviewPgError({ driverError: { code: '22P02' } }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityOverviewValidationException,
  );
});
