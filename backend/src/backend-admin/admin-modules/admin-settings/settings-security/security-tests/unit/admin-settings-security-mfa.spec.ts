// RESPONSIBILITY: Unit specification for real TOTP MFA status, setup, verify/enable, disable, fail-closed key checks, and audit hygiene (AD-U05-B01).

import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { describe, it } from 'node:test';
import { BadRequestException, ConflictException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';

import { computeTotpCode } from '@/core/identity/helpers/core-totp.helper.js';
import { decryptMfaSecret } from '@/core/identity/helpers/core-mfa-cipher.helper.js';
import { AdminSettingsSecurityMfaRepository, type MfaAuditLogInput, type UserMfaStateRecord } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-mfa.repository.js';
import { AdminSettingsSecurityMfaService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security-mfa.service.js';
import { AdminSettingsSecurityMfaController } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-controllers/admin-settings-security-mfa.controller.js';
import { AdminSettingsSecurityValidationException } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-exceptions/admin-settings-security.exceptions.js';
import { SKIP_IDEMPOTENCY_PAYLOAD_STORAGE_KEY } from '@/backend-admin/admin-core/admin-decorators/admin-skip-idempotency-payload-storage.decorator.js';

import type { DataSource, EntityManager } from 'typeorm';

const ACTOR_ID = '55555555-5555-4555-8555-555555555555';
const LIB_ID = '11111111-1111-4111-8111-111111111111';
const TEST_KEY_HEX = randomBytes(32).toString('hex');

interface InMemoryMfaHarness {
  readonly service: AdminSettingsSecurityMfaService;
  readonly state: { current: UserMfaStateRecord };
  readonly audits: MfaAuditLogInput[];
}

function createHarness(): InMemoryMfaHarness {
  const state: { current: UserMfaStateRecord } = {
    current: { email: 'owner@libraryos.test', mfaEnabled: false, mfaSecretEncrypted: null, mfaEnrolledAt: null },
  };
  const audits: MfaAuditLogInput[] = [];
  const repo = {
    getUserMfaState: async (_m: EntityManager, userId: string) => (userId === ACTOR_ID ? { ...state.current } : null),
    savePendingMfaSecret: async (_m: EntityManager, userId: string, encryptedSecret: string) => {
      if (userId !== ACTOR_ID) return false;
      state.current = { ...state.current, mfaEnabled: false, mfaSecretEncrypted: encryptedSecret, mfaEnrolledAt: null };
      return true;
    },
    enableUserMfa: async (_m: EntityManager, userId: string) => {
      if (userId !== ACTOR_ID || !state.current.mfaSecretEncrypted) return null;
      const enrolledAt = '2026-12-25T12:00:00.000Z';
      state.current = { ...state.current, mfaEnabled: true, mfaEnrolledAt: enrolledAt };
      return { enrolledAt };
    },
    disableUserMfa: async (_m: EntityManager, userId: string) => {
      if (userId !== ACTOR_ID) return false;
      state.current = { ...state.current, mfaEnabled: false, mfaSecretEncrypted: null, mfaEnrolledAt: null };
      return true;
    },
    writeMfaAuditLog: async (_m: EntityManager, input: MfaAuditLogInput) => { audits.push(input); },
  } as unknown as AdminSettingsSecurityMfaRepository;
  const ds = {
    isInitialized: true,
    manager: {},
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
  } as unknown as DataSource;
  return { service: new AdminSettingsSecurityMfaService(ds, repo), state, audits };
}

function withMfaKey(key: string | undefined, fn: () => Promise<void>): Promise<void> {
  const previous = process.env.MFA_ENCRYPTION_KEY;
  if (key === undefined) delete process.env.MFA_ENCRYPTION_KEY;
  else process.env.MFA_ENCRYPTION_KEY = key;
  return fn().finally(() => {
    if (previous === undefined) delete process.env.MFA_ENCRYPTION_KEY;
    else process.env.MFA_ENCRYPTION_KEY = previous;
  });
}

describe('AdminSettingsSecurityMfaService (AD-U05-B01)', () => {
  it('returns 200 with keyConfigured=false when MFA_ENCRYPTION_KEY is missing or invalid', async () => {
    await withMfaKey(undefined, async () => {
      const { service } = createHarness();
      const res = await service.getStatus(ACTOR_ID);
      assert.equal(res.statusCode, 200);
      assert.equal(res.success, true);
      assert.deepEqual(res.data, { enabled: false, enrolledAt: null, keyConfigured: false });
    });
    await withMfaKey('not-a-32-byte-key', async () => {
      const { service } = createHarness();
      const res = await service.getStatus(ACTOR_ID);
      assert.equal(res.data.keyConfigured, false);
    });
  });

  it('fails closed with 503 on setup, verify, and disable when MFA_ENCRYPTION_KEY is absent', async () => {
    await withMfaKey(undefined, async () => {
      const { service } = createHarness();
      for (const op of [() => service.setup(ACTOR_ID), () => service.verifyAndEnable(ACTOR_ID, '123456'), () => service.disable(ACTOR_ID, '123456')]) {
        await assert.rejects(op, (err: unknown) => {
          assert.ok(err instanceof ServiceUnavailableException);
          assert.equal(err.getStatus(), 503);
          assert.equal((err.getResponse() as { errorCode: string }).errorCode, 'MFA_ENCRYPTION_KEY_MISSING');
          return true;
        });
      }
    });
  });

  it('completes setup -> verify -> already-enabled 409 -> invalid code 401 -> disable roundtrip with leak-free audit logs', async () => {
    await withMfaKey(TEST_KEY_HEX, async () => {
      const { service, state, audits } = createHarness();

      // Cannot verify before setup (400) or disable before enabled (400)
      await assert.rejects(() => service.verifyAndEnable(ACTOR_ID, '123456'), BadRequestException);
      await assert.rejects(() => service.disable(ACTOR_ID, '123456'), BadRequestException);

      // Setup generates encrypted pending secret and otpauth URI
      const setupRes = await service.setup(ACTOR_ID);
      assert.equal(setupRes.statusCode, 200);
      assert.ok(setupRes.data.otpauthUri.startsWith('otpauth://totp/LibraryOS:owner%40libraryos.test?'));
      assert.match(setupRes.data.manualEntryKey, /^[A-Z2-7]{32}$/);
      assert.ok(setupRes.data.secretMasked.includes('****'));
      assert.notEqual(setupRes.data.secretMasked, setupRes.data.manualEntryKey);
      assert.equal(state.current.mfaEnabled, false);
      assert.ok(state.current.mfaSecretEncrypted?.startsWith('v1:'));
      assert.equal(decryptMfaSecret(state.current.mfaSecretEncrypted!, TEST_KEY_HEX), setupRes.data.manualEntryKey);

      // Malformed code -> 400; wrong 6-digit code -> 401
      await assert.rejects(() => service.verifyAndEnable(ACTOR_ID, '12ab56'), AdminSettingsSecurityValidationException);
      const validCode = computeTotpCode(setupRes.data.manualEntryKey);
      const wrongCode = validCode === '000000' ? '999999' : String((Number(validCode) + 500_000) % 1_000_000).padStart(6, '0');
      await assert.rejects(() => service.verifyAndEnable(ACTOR_ID, wrongCode), UnauthorizedException);
      assert.equal(state.current.mfaEnabled, false);

      // Valid TOTP enables MFA and writes leak-free audit log
      const enableRes = await service.verifyAndEnable(ACTOR_ID, validCode, LIB_ID, 'LIBRARY_OWNER');
      assert.equal(enableRes.data.enabled, true);
      assert.ok(enableRes.data.enrolledAt);
      assert.equal(state.current.mfaEnabled, true);

      // Re-running setup while enabled fails with 409 Conflict
      await assert.rejects(() => service.setup(ACTOR_ID), ConflictException);

      // Wrong code cannot disable MFA (401)
      await assert.rejects(() => service.disable(ACTOR_ID, wrongCode, LIB_ID), UnauthorizedException);
      assert.equal(state.current.mfaEnabled, true);

      // Valid code disables MFA and wipes stored ciphertext
      const disableRes = await service.disable(ACTOR_ID, validCode, LIB_ID, 'LIBRARY_OWNER');
      assert.deepEqual(disableRes.data, { enabled: false, enrolledAt: null });
      assert.equal(state.current.mfaEnabled, false);
      assert.equal(state.current.mfaSecretEncrypted, null);

      // Audit entries contain zero secret/ciphertext/code/URI leakage
      assert.equal(audits.length, 2);
      assert.deepEqual(audits.map((a) => a.operation), ['MFA_ENABLED', 'MFA_DISABLED']);
      const serialized = JSON.stringify(audits);
      assert.equal(serialized.includes(setupRes.data.manualEntryKey), false);
      assert.equal(serialized.includes(validCode), false);
      assert.equal(serialized.includes('otpauth://'), false);
    });
  });

  it('marks setup controller handler to skip idempotency payload persistence for one-time secret safety', () => {
    const setupHandler = AdminSettingsSecurityMfaController.prototype.setup;
    assert.equal(Reflect.getMetadata(SKIP_IDEMPOTENCY_PAYLOAD_STORAGE_KEY, setupHandler), true);
  });

  it('repository queries unify public.users and canonical public.user_mfa_enrollments scoped to verified userId', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('LEFT JOIN public.user_mfa_enrollments')) {
          return [{ email: 'a@b.c', mfa_enabled: false, mfa_secret_encrypted: null, mfa_enrolled_at: null }];
        }
        if (sql.includes('RETURNING mfa_enrolled_at')) return [{ mfa_enrolled_at: '2026-12-25T12:00:00.000Z' }];
        return [{ id: ACTOR_ID }];
      },
    } as unknown as EntityManager;
    const repo = new AdminSettingsSecurityMfaRepository();
    await repo.getUserMfaState(manager, ACTOR_ID, true);
    await repo.savePendingMfaSecret(manager, ACTOR_ID, 'v1:enc');
    await repo.enableUserMfa(manager, ACTOR_ID);
    await repo.disableUserMfa(manager, ACTOR_ID);
    await repo.writeMfaAuditLog(manager, {
      libraryId: LIB_ID, actorId: ACTOR_ID, actorRole: 'ADMIN', operation: 'MFA_ENABLED',
      requestId: LIB_ID, oldMfaEnabled: false, newMfaEnabled: true,
    });
    assert.equal(calls.length, 8);
    // getUserMfaState
    assert.ok(calls[0]!.sql.includes('u.id = $1::uuid AND u.deleted_at IS NULL'));
    assert.ok(calls[0]!.sql.includes('LEFT JOIN public.user_mfa_enrollments'));
    assert.ok(calls[0]!.sql.includes('FOR UPDATE OF u'));
    // savePendingMfaSecret -> users + user_mfa_enrollments PENDING
    assert.ok(calls[1]!.sql.includes('mfa_enabled = false, mfa_enrolled_at = NULL'));
    assert.ok(calls[2]!.sql.includes('INSERT INTO public.user_mfa_enrollments'));
    assert.equal(calls[2]!.params[1], ACTOR_ID);
    assert.equal(calls[2]!.params[2], 'PENDING');
    assert.equal(calls[2]!.params[3], null);
    // enableUserMfa -> users + user_mfa_enrollments ACTIVE
    assert.ok(calls[3]!.sql.includes('clock_timestamp()'));
    assert.ok(calls[4]!.sql.includes('INSERT INTO public.user_mfa_enrollments'));
    assert.equal(calls[4]!.params[1], ACTOR_ID);
    assert.equal(calls[4]!.params[2], 'ACTIVE');
    assert.equal(calls[4]!.params[3], '2026-12-25T12:00:00.000Z');
    // disableUserMfa -> users + user_mfa_enrollments DISABLED
    assert.ok(calls[5]!.sql.includes('mfa_secret_encrypted = NULL'));
    assert.ok(calls[6]!.sql.includes('INSERT INTO public.user_mfa_enrollments'));
    assert.equal(calls[6]!.params[1], ACTOR_ID);
    assert.equal(calls[6]!.params[2], 'DISABLED');
    assert.equal(calls[6]!.params[3], null);
    // audit log
    assert.ok(calls[7]!.sql.includes('INSERT INTO public.audit_logs'));
  });
});
