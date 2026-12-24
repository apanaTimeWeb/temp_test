// RESPONSIBILITY: Behavioral unit tests for superadmin-security-mfa (GET no auto-write, DoS bounds, RAG, PG error map, corrupt JSON safety, 8-state mock catalog).
// FLOW: node --test -> SuperadminSecurityMfaService / helpers / RAG mapper / mock scenarios

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_SECURITY_MFA_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-constants/superadmin-security-mfa-events.constants.js';
import {
  SuperadminSecurityMfaConflictException,
  SuperadminSecurityMfaNotFoundException,
  SuperadminSecurityMfaValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';
import { mapMfaPolicyToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-mappers/superadmin-security-mfa-rag.mapper.js';
import {
  appendMfaAuditAndOutbox,
  mapMfaPgError,
  parseStringArray,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-helpers.js';
import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';
import {
  MFA_MOCK_ACTOR,
  MFA_MOCK_ENROLLMENT,
  MFA_MOCK_POLICY,
  MFA_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-tests/fixtures/superadmin-security-mfa-mock-scenarios.js';
import type {
  MfaEnrollmentRecord,
  MfaRecoveryCodesRecord,
  MfaRepositoryPort,
  SuperadminSecurityMfaPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-types/superadmin-security-mfa-types.js';

function createRepoDouble(
  initialPolicy: SuperadminSecurityMfaPolicyRecord | null = null,
  initialEnrollments: MfaEnrollmentRecord[] = [],
  liveDb = false,
): MfaRepositoryPort & { saveCalls: number } {
  let policy = initialPolicy;
  let recovery: MfaRecoveryCodesRecord | null = null;
  const enrollments = new Map<string, MfaEnrollmentRecord>(initialEnrollments.map((e) => [e.id, e]));
  const double: MfaRepositoryPort & { saveCalls: number } = {
    saveCalls: 0,
    hasLiveDatabase: () => liveDb,
    async getPolicyAsync() {
      return policy;
    },
    async savePolicyAsync(next) {
      double.saveCalls += 1;
      policy = next;
      return next;
    },
    async getRecoveryCodesAsync() {
      return recovery;
    },
    async saveRecoveryCodesAsync(next) {
      recovery = next;
      return next;
    },
    async findEnrollmentsAsync(query) {
      const filtered = Array.from(enrollments.values()).filter((e) => {
        if (query.role !== 'All' && e.role !== query.role) return false;
        if (query.search) {
          const s = query.search.toLowerCase();
          return e.name.toLowerCase().includes(s) || e.email.toLowerCase().includes(s);
        }
        return true;
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      const offset = (query.page - 1) * query.limit;
      return {
        items: filtered.slice(offset, offset + query.limit),
        meta: { total, page: query.page, limit: query.limit, totalPages, hasNextPage: query.page < totalPages, hasPrevPage: query.page > 1 },
      };
    },
    async recordTestAuthAsync(id) {
      const existing = enrollments.get(id);
      if (!existing) throw new SuperadminSecurityMfaNotFoundException();
      const lastVerified = new Date().toISOString();
      enrollments.set(id, { ...existing, lastVerified });
      return { challenged: true as const, id, lastVerified, email: existing.email };
    },
  };
  return double;
}

test('security-mfa updates, retrieves policy, regenerates recovery codes, and manages enrollments', async () => {
  const service = new SuperadminSecurityMfaService(createRepoDouble(null, [MFA_MOCK_ENROLLMENT]));

  const updated = await service.updatePolicy(MFA_MOCK_ACTOR, {
    enabled: true,
    enforcedForSuperadmin: true,
    enforcedForLibraryAdmin: true,
    stepUpAuth: false,
    allowedMethods: ['TOTP', 'WEBAUTHN'],
    graceLogins: 0,
  });
  assert.equal(updated.enforcedForLibraryAdmin, true);
  assert.equal(updated.stepUpAuth, false);

  const fetched = await service.getPolicy(MFA_MOCK_ACTOR);
  assert.deepEqual(fetched.allowedMethods, ['TOTP', 'WEBAUTHN']);

  const codes = await service.regenerateRecoveryCodes(MFA_MOCK_ACTOR);
  assert.equal(codes.codes.length, 10);
  const storedCodes = await service.getRecoveryCodes(MFA_MOCK_ACTOR);
  assert.equal(storedCodes.codes.length, 10);

  const enrollments = await service.listEnrollments(MFA_MOCK_ACTOR, { role: 'SuperAdmin' });
  assert.equal(enrollments.total, 1);

  const challenge = await service.dispatchTestAuth(MFA_MOCK_ACTOR, 'enr-1');
  assert.equal(challenge.challenged, true);

  await assert.rejects(
    () =>
      service.updatePolicy(MFA_MOCK_ACTOR, {
        enforcedForSuperadmin: true,
        enforcedForLibraryAdmin: false,
        allowedMethods: [],
        graceLogins: 10,
      }),
    (err: unknown) => err instanceof SuperadminSecurityMfaValidationException,
  );
});

test('security-mfa GET never auto-writes even with live DB and fails closed without DataSource', async () => {
  const liveRepo = createRepoDouble(null, [], true);
  const emptyLiveService = new SuperadminSecurityMfaService(liveRepo);
  await assert.rejects(() => emptyLiveService.getPolicy(MFA_MOCK_ACTOR), /No MFA policy/i);
  assert.equal(liveRepo.saveCalls, 0);

  const unseededService = new SuperadminSecurityMfaService();
  await assert.rejects(() => unseededService.getPolicy(MFA_MOCK_ACTOR), /DataSource is not initialized/i);
});

test('security-mfa rejects unauthorized actor and page > 10000 DoS query', async () => {
  const service = new SuperadminSecurityMfaService(createRepoDouble(MFA_MOCK_POLICY));
  await assert.rejects(
    () => service.getPolicy({ actorId: 'staff-1', roleId: 'STAFF', permissions: [] }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
  await assert.rejects(
    () => service.listEnrollments(MFA_MOCK_ACTOR, { page: 10001 }),
    (err: unknown) => err instanceof SuperadminSecurityMfaValidationException,
  );
  await assert.rejects(
    () => service.dispatchTestAuth(MFA_MOCK_ACTOR, '   '),
    (err: unknown) => err instanceof SuperadminSecurityMfaValidationException,
  );
});

test('security-mfa helpers harden corrupt JSON, map PG errors, emit Rule 50 events, and sanitize RAG markdown', async () => {
  assert.deepEqual(parseStringArray('{not-json'), []);
  assert.deepEqual(parseStringArray('["TOTP","WEBAUTHN"]'), ['TOTP', 'WEBAUTHN']);
  assert.deepEqual(parseStringArray(null), []);

  assert.throws(
    () => mapMfaPgError({ code: '23505' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityMfaConflictException,
  );
  assert.throws(
    () => mapMfaPgError({ code: '22P02' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityMfaValidationException,
  );

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  await appendMfaAuditAndOutbox(
    {
      async query(sql, params) {
        captured.push({ sql, params });
        return [];
      },
    },
    'MFA_POLICY_UPDATED',
    'MFA_POLICY',
    'default',
    {
      actorId: MFA_MOCK_ACTOR.actorId,
      roleId: MFA_MOCK_ACTOR.roleId,
      requestId: MFA_MOCK_ACTOR.requestId ?? '',
      ipAddress: MFA_MOCK_ACTOR.ipAddress ?? '',
    },
    { enabled: true },
  );
  const auditInsert = captured.find((q) => q.sql.includes('public.audit_logs'));
  const outboxInsert = captured.find((q) => q.sql.includes('public.outbox_events'));
  assert.ok(auditInsert?.sql.includes('$6::text'));
  assert.equal(outboxInsert?.params?.[2], SUPERADMIN_SECURITY_MFA_EVENTS.UPDATED);

  const rag = mapMfaPolicyToRagMarkdown({
    ...MFA_MOCK_POLICY,
    updatedAt: '2026-12-20\n|injected',
  });
  assert.equal(rag.format, 'rag');
  assert.ok(!rag.markdown.includes('|injected'));
  assert.equal(Object.keys(MFA_MOCK_SCENARIOS).length, 8);
});

test('security-mfa rejects unknown query params (.strict) and unwraps nested driverError.code', async () => {
  const service = new SuperadminSecurityMfaService(createRepoDouble(MFA_MOCK_POLICY));
  await assert.rejects(
    () => service.listEnrollments(MFA_MOCK_ACTOR, { page: 1, bogus: 'x' }),
    (err: unknown) => err instanceof SuperadminSecurityMfaValidationException,
  );
  assert.throws(
    () => mapMfaPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityMfaConflictException,
  );
});
