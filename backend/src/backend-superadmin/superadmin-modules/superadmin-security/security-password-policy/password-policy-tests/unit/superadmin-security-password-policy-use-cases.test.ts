// RESPONSIBILITY: Behavioral unit tests for superadmin-security-password-policy (GET no auto-write, Rule 50 event, PG error map, RAG sanitization, 8-state mock catalog).
// FLOW: node --test -> SuperadminSecurityPasswordPolicyService / helpers / RAG mapper / mock scenarios

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_SECURITY_PASSWORD_POLICY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-constants/superadmin-security-password-policy-events.constants.js';
import {
  SuperadminSecurityPasswordPolicyConflictException,
  SuperadminSecurityPasswordPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-exceptions/superadmin-security-password-policy-exceptions.js';
import { mapPasswordPolicyToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-mappers/superadmin-security-password-policy-rag.mapper.js';
import {
  appendPasswordPolicyAuditAndOutbox,
  mapPasswordPolicyPgError,
  mapPasswordPolicyRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-repositories/superadmin-security-password-policy-helpers.js';
import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';
import {
  PASSWORD_POLICY_MOCK_ACTOR,
  PASSWORD_POLICY_MOCK_RECORD,
  PASSWORD_POLICY_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-tests/fixtures/superadmin-security-password-policy-mock-scenarios.js';
import type {
  PasswordPolicyRepositoryPort,
  SuperadminSecurityPasswordPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-types/superadmin-security-password-policy-types.js';

function createRepoDouble(
  initial: SuperadminSecurityPasswordPolicyRecord | null = null,
  liveDb = false,
): PasswordPolicyRepositoryPort & { saveCalls: number } {
  let stored = initial;
  const double: PasswordPolicyRepositoryPort & { saveCalls: number } = {
    saveCalls: 0,
    hasLiveDatabase: () => liveDb,
    async getPolicyAsync() {
      return stored;
    },
    async savePolicyAsync(next) {
      double.saveCalls += 1;
      stored = next;
      return next;
    },
  };
  return double;
}

test('security-password-policy validates all complexity/hashing bounds and persists policy', async () => {
  const service = new SuperadminSecurityPasswordPolicyService(createRepoDouble(null));

  const updated = await service.updatePolicy(PASSWORD_POLICY_MOCK_ACTOR, {
    upper: true,
    symbol: true,
    length: 14,
    expiry: 60,
    requireNumbers: false,
    requireLowercase: true,
    preventHistoryCount: 8,
    hashingAlgorithm: 'bcrypt',
  });
  assert.equal(updated.length, 14);
  assert.equal(updated.requireNumbers, false);
  assert.equal(updated.preventHistoryCount, 8);
  assert.equal(updated.hashingAlgorithm, 'bcrypt');

  const fetched = await service.getPolicy(PASSWORD_POLICY_MOCK_ACTOR);
  assert.equal(fetched.length, 14);
  assert.equal(fetched.expiry, 60);
  assert.equal(fetched.hashingAlgorithm, 'bcrypt');

  await assert.rejects(
    () =>
      service.updatePolicy(PASSWORD_POLICY_MOCK_ACTOR, {
        upper: true,
        symbol: true,
        length: 4,
        expiry: 60,
      }),
    (err: unknown) => err instanceof SuperadminSecurityPasswordPolicyValidationException,
  );
});

test('security-password-policy GET never auto-writes even with live DB and fails closed without DataSource', async () => {
  const liveRepo = createRepoDouble(null, true);
  const emptyLiveService = new SuperadminSecurityPasswordPolicyService(liveRepo);
  await assert.rejects(() => emptyLiveService.getPolicy(PASSWORD_POLICY_MOCK_ACTOR), /No password policy/i);
  assert.equal(liveRepo.saveCalls, 0);

  const unseededService = new SuperadminSecurityPasswordPolicyService();
  await assert.rejects(() => unseededService.getPolicy(PASSWORD_POLICY_MOCK_ACTOR), /DataSource is not initialized/i);
});

test('security-password-policy rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityPasswordPolicyService(createRepoDouble(null));
  await assert.rejects(
    () => service.getPolicy({ actorId: 'staff-1', roleId: 'STAFF', permissions: [] }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});

test('security-password-policy helpers align default length=12, emit Rule 50 event, map PG errors, and sanitize RAG', async () => {
  const mapped = mapPasswordPolicyRow({
    upper: true,
    symbol: true,
    length: null as unknown as number,
    expiry: null as unknown as number,
    require_numbers: true,
    require_lowercase: true,
    prevent_history_count: null as unknown as number,
    hashing_algorithm: 'Argon2id',
    updated_at: '2026-12-20T00:00:00.000Z',
  });
  assert.equal(mapped.length, 12);
  assert.equal(mapped.expiry, 90);
  assert.equal(mapped.preventHistoryCount, 5);

  assert.throws(
    () => mapPasswordPolicyPgError({ code: '23505' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityPasswordPolicyConflictException,
  );
  assert.throws(
    () => mapPasswordPolicyPgError({ code: '22P02' }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityPasswordPolicyValidationException,
  );

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  await appendPasswordPolicyAuditAndOutbox(
    {
      async query(sql, params) {
        captured.push({ sql, params });
        return [];
      },
    },
    'PASSWORD_POLICY_UPDATED',
    {
      actorId: PASSWORD_POLICY_MOCK_ACTOR.actorId,
      roleId: PASSWORD_POLICY_MOCK_ACTOR.roleId,
      requestId: PASSWORD_POLICY_MOCK_ACTOR.requestId ?? '',
      ipAddress: PASSWORD_POLICY_MOCK_ACTOR.ipAddress ?? '',
    },
    { length: 14 },
  );
  const auditInsert = captured.find((q) => q.sql.includes('public.audit_logs'));
  const outboxInsert = captured.find((q) => q.sql.includes('public.outbox_events'));
  assert.ok(auditInsert?.sql.includes('$5::text'));
  assert.equal(outboxInsert?.params?.[2], SUPERADMIN_SECURITY_PASSWORD_POLICY_EVENTS.UPDATED);

  const rag = mapPasswordPolicyToRagMarkdown({
    ...PASSWORD_POLICY_MOCK_RECORD,
    updatedAt: '2026-12-20\n|injected',
  });
  assert.equal(rag.format, 'rag');
  assert.ok(!rag.markdown.includes('|injected'));
  assert.equal(Object.keys(PASSWORD_POLICY_MOCK_SCENARIOS).length, 8);
});

test('security-password-policy rejects extra payload keys (.strict) and unwraps nested driverError.code', async () => {
  const service = new SuperadminSecurityPasswordPolicyService(createRepoDouble(null));
  await assert.rejects(
    () => service.updatePolicy(PASSWORD_POLICY_MOCK_ACTOR, { upper: true, symbol: true, length: 12, expiry: 90, extra: 1 }),
    (err: unknown) => err instanceof SuperadminSecurityPasswordPolicyValidationException,
  );
  assert.throws(
    () => mapPasswordPolicyPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg'),
    (err: unknown) => err instanceof SuperadminSecurityPasswordPolicyConflictException,
  );
});
