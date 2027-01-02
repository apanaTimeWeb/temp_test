// RESPONSIBILITY: Behavioral unit tests for settings-security RFC 6238 TOTP, session revocation on password change, self-lockout guards, tenant-scoped history, and RAG redaction.
// FLOW: node/tsx test runner -> manager-settings-security.spec.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { MANAGER_SECURITY_EVENTS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';
import {
  ManagerSettingsSecurityConflictException,
  ManagerSettingsSecurityDatabaseUnavailableException,
  ManagerSettingsSecurityForbiddenException,
  ManagerSettingsSecurityNotFoundException,
  ManagerSettingsSecurityTransactionFailedException,
  ManagerSettingsSecurityUnauthorizedException,
  ManagerSettingsSecurityValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-exceptions/manager-settings-security.exceptions.js';
import { mapManagerSettingsSecurityListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security-rag.mapper.js';
import { ManagerSettingsSecurityRepository } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security.repository.js';
import {
  generateRandomBase32TotpSecret,
  hashScryptPasswordAsync,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';
import { computeTotpCode, verifyTotpCode } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-totp.helper.js';
import { ManagerSettingsSecurityService } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.js';
import { MANAGERSETTINGSSECURITY_8_STATES } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-tests/fixtures/manager-settings-security-8states.fixture.js';
import { createManagerSettingsSecurityHarness } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-tests/harness/manager-settings-security.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const USER_ID = '44444444-4444-4444-8444-444444444444';
const SESS_CURR = '55555555-5555-4555-8555-555555555555';
const SESS_OTHER = '77777777-7777-4777-8777-777777777777';
const POL_ID = '66666666-6666-4666-8666-666666666666';

describe('ManagerSettingsSecurity behavioral unit suite', () => {
  it('provides 8-state fixture, dotted exceptions, random secrets, and RFC 6238 TOTP verification', () => {
    assert.equal(Object.keys(MANAGERSETTINGSSECURITY_8_STATES).length, 8);
    assert.equal(createManagerSettingsSecurityHarness().buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(new ManagerSettingsSecurityValidationException().errorCode, 'MANAGER.SECURITY.VALIDATION_FAILED');
    assert.equal(new ManagerSettingsSecurityUnauthorizedException().getStatus(), 401);
    assert.equal(new ManagerSettingsSecurityForbiddenException().getStatus(), 403);
    assert.equal(new ManagerSettingsSecurityNotFoundException().getStatus(), 404);
    assert.equal(new ManagerSettingsSecurityConflictException().getStatus(), 409);
    assert.equal(new ManagerSettingsSecurityDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerSettingsSecurityTransactionFailedException().getStatus(), 500);

    const secret = generateRandomBase32TotpSecret();
    assert.notEqual(secret, generateRandomBase32TotpSecret());
    assert.match(secret, /^[A-Z2-7]{20}$/);

    const now = 1_700_000_000_000;
    const validCode = computeTotpCode(secret, Math.floor(now / 30_000));
    assert.equal(verifyTotpCode(secret, validCode, now), true);
    assert.equal(verifyTotpCode(secret, validCode === '000000' ? '111111' : '000000', now), false);
  });

  it('deeply redacts nested profile, twoFactor, sessions, history, and libraryId in RAG envelope', () => {
    const rag = mapManagerSettingsSecurityListToRag({
      success: true,
      data: {
        libraryId: LIB_ID,
        policy: { mfaRequired: true, sessionTimeoutMinutes: 60 },
        recentAlerts: [{ id: 'a1', severity: 'HIGH_RISK', ipAddress: '10.0.0.1', managerName: 'Amit' }],
        profile: { email: 'm@lib.com', phone: '9999999999' },
        twoFactor: { enabled: true, secretKey: 'SECRETKEY', qrPayload: 'otpauth://...' },
        activeSessions: [{ id: SESS_CURR, ip: '10.0.0.2' }],
        loginHistory: [{ id: 'l1', ip: '10.0.0.3' }],
      },
    }) as { format: string; data: { metadata: Record<string, unknown> } };
    assert.equal(rag.format, 'rag');
    const serialized = JSON.stringify(rag.data.metadata);
    for (const leaked of ['m@lib.com', '9999999999', 'SECRETKEY', 'otpauth://', '10.0.0.1', '10.0.0.2', 'Amit', LIB_ID]) {
      assert.equal(serialized.includes(leaked), false);
    }
  });

  it('never leaks secretKey on GET, separates org mfaRequired from personal 2FA, and checks tenant membership for login history', async () => {
    const queries: string[] = [];
    const repo = new ManagerSettingsSecurityRepository();
    const fakeEm = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.admin_security_policies')) return [{ mfaRequired: true, sessionTimeoutMinutes: 60, maxFailedAttempts: 5, ipAllowlist: [] }];
        if (sql.includes('LEFT JOIN public.user_mfa_enrollments')) return [{ status: 'ACTIVE', last_verified_at: '2026-01-10T00:00:00.000Z', mfa_enabled: false }];
        if (sql.includes('COUNT(*)::int AS total')) return [{ total: 72 }];
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm, transaction: async (fn: (em: typeof fakeEm) => unknown) => fn(fakeEm) };
    const service = new ManagerSettingsSecurityService(fakeDs as never, repo);

    await assert.rejects(() => service.getSecurityOverview(LIB_ID, BR_B, { actorBranchId: BR_A, actorId: USER_ID }), ManagerSettingsSecurityForbiddenException);
    const overview = await service.getSecurityOverview(LIB_ID, BR_A, { actorBranchId: BR_A, actorId: USER_ID });
    assert.equal(overview.data.mfaRequired, true);
    assert.equal(overview.data.twoFactor?.enabled, false);
    assert.equal(overview.data.twoFactor?.secretKey, '');
    assert.equal(overview.data.twoFactor?.qrPayload, '');
    assert.equal(overview.data.twoFactor?.backupCodesRemaining, 0);
    assert.equal(overview.data.loginHistoryTotal, 72);
    assert.equal(queries.some((s) => s.includes('role_user_assignments rua') && s.includes('user_login_attempts')), true);
    assert.equal(queries.some((s) => s.includes("operation = 'PASSWORD_CHANGED'")), true);
  });

  it('blocks self-session lockout, requires sessionId for revoke-others, revokes sessions on password change, and enforces real TOTP', async () => {
    const timeline: string[] = [];
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const secret = generateRandomBase32TotpSecret();
    const validTotp = computeTotpCode(secret, Math.floor(Date.now() / 30_000));
    const oldHash = await hashScryptPasswordAsync('OldPass!123');
    const fakeAuthCtx = {
      invalidateSession: async () => { timeline.push('invalidateSession'); },
      invalidateUser: async () => { timeline.push('invalidateUser'); },
    };
    const repo = new ManagerSettingsSecurityRepository(fakeAuthCtx as never);
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.admin_security_policies') && sql.includes('FOR UPDATE')) return [{ id: POL_ID, mfa_required: false, session_timeout_minutes: 60 }];
        if (sql.includes('SELECT status, secret_ref FROM public.user_mfa_enrollments')) return [{ status: 'PENDING', secret_ref: secret }];
        if (sql.includes('UPDATE public.user_sessions')) return [{ id: SESS_OTHER }];
        if (sql.includes('UPDATE public.users') && sql.includes('RETURNING id::text AS id')) return [{ id: USER_ID }];
        if (sql.includes('FROM public.users') && sql.includes('FOR UPDATE')) return [{ id: USER_ID, password_hash: oldHash }];
        return [];
      },
    };
    const fakeDs = {
      isInitialized: true,
      manager: fakeEm,
      transaction: async (fn: (em: typeof fakeEm) => Promise<unknown>) => {
        const res = await fn(fakeEm);
        timeline.push('txCommitted');
        return res;
      },
    };
    const service = new ManagerSettingsSecurityService(fakeDs as never, repo);

    // Self-lockout blocked
    await assert.rejects(() => service.revokeSession(LIB_ID, { actorId: USER_ID, sessionId: SESS_CURR }, SESS_CURR), ManagerSettingsSecurityValidationException);
    await assert.rejects(() => service.revokeOtherSessions(LIB_ID, { actorId: USER_ID }), ManagerSettingsSecurityValidationException);

    // Wrong TOTP rejected; valid TOTP enables MFA and rotates 8 hashed backup codes
    await assert.rejects(() => service.verifyMfa(LIB_ID, { actorId: USER_ID }, { totpCode: validTotp === '000000' ? '111111' : '000000' }), ManagerSettingsSecurityValidationException);
    timeline.length = 0;
    queries.length = 0;
    const enabled = await service.verifyMfa(LIB_ID, { actorId: USER_ID }, { totpCode: validTotp });
    assert.equal(enabled.data.enabled, true);
    assert.equal(enabled.data.backupCodes.length, 8);
    assert.deepEqual(timeline, ['txCommitted', 'invalidateUser']);
    assert.equal(queries.some((q) => q.sql.includes('DELETE FROM public.user_mfa_backup_codes') && q.params[0] === USER_ID), true);
    const backupInsert = queries.find((q) => q.sql.includes('INSERT INTO public.user_mfa_backup_codes'));
    assert.ok(backupInsert);
    assert.equal(backupInsert.params[0], USER_ID);
    assert.equal(backupInsert.params[1], LIB_ID);
    for (const plainCode of enabled.data.backupCodes) {
      assert.match(plainCode, /^[A-F0-9]{5}-[A-F0-9]{5}$/);
      assert.equal(backupInsert.params.includes(plainCode), false);
    }
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_SECURITY_EVENTS.MFA_ENABLED)), true);

    // Policy update does NOT mutate personal MFA
    queries.length = 0;
    await service.updateSecurityPolicy(LIB_ID, { branchId: BR_A, mfaRequired: true }, { actorId: USER_ID, actorBranchId: BR_A, actorRole: 'ADMIN' });
    assert.equal(queries.some((q) => /INSERT INTO|UPDATE/i.test(q.sql) && q.sql.includes('user_mfa_enrollments')), false);

    // Password change revokes ALL active sessions (including current) inside the same transaction
    timeline.length = 0;
    queries.length = 0;
    const pwRes = await service.changePassword(
      LIB_ID,
      { actorId: USER_ID, sessionId: SESS_CURR, actorRole: 'MANAGER' },
      { currentPassword: 'OldPass!123', newPassword: 'NewPass@456Aa', confirmPassword: 'NewPass@456Aa' },
    );
    assert.equal(pwRes.data.revokedSessionsCount, 1);
    assert.deepEqual(timeline, ['txCommitted', 'invalidateUser']);
    assert.equal(
      queries.some((q) => q.sql.includes('UPDATE public.user_sessions') && !q.sql.includes('id <> $2::uuid')),
      true,
    );

    // Default platform password policy fallback matches DTO/seed minLength=12
    const fallbackPolicy = await repo.getPlatformPasswordPolicy({ query: async () => [] } as never);
    assert.equal(fallbackPolicy.minLength, 12);
    const nullRowPolicy = await repo.getPlatformPasswordPolicy({ query: async () => [{ length: null }] } as never);
    assert.equal(nullRowPolicy.minLength, 12);
  });
});
