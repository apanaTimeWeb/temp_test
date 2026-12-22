// RESPONSIBILITY: Behavioral unit tests for settings-security TOTP fix, cross-branch 403, post-commit invalidation, audit/outbox, and deep RAG redaction.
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
  hashScryptPassword,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';
import { ManagerSettingsSecurityService } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.js';
import { MANAGERSETTINGSSECURITY_8_STATES } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-tests/fixtures/manager-settings-security-8states.fixture.js';
import { createManagerSettingsSecurityHarness } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-tests/harness/manager-settings-security.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const USER_ID = '44444444-4444-4444-8444-444444444444';
const SESS_ID = '55555555-5555-4555-8555-555555555555';
const POL_ID = '66666666-6666-4666-8666-666666666666';

describe('ManagerSettingsSecurity behavioral unit suite', () => {
  it('provides 8-state fixture, dotted exceptions, empty totalPages=0, and non-deterministic random TOTP secrets', () => {
    assert.equal(Object.keys(MANAGERSETTINGSSECURITY_8_STATES).length, 8);
    assert.equal(createManagerSettingsSecurityHarness().buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(new ManagerSettingsSecurityValidationException().errorCode, 'MANAGER.SECURITY.VALIDATION_FAILED');
    assert.equal(new ManagerSettingsSecurityUnauthorizedException().getStatus(), 401);
    assert.equal(new ManagerSettingsSecurityForbiddenException().getStatus(), 403);
    assert.equal(new ManagerSettingsSecurityNotFoundException().getStatus(), 404);
    assert.equal(new ManagerSettingsSecurityConflictException().getStatus(), 409);
    assert.equal(new ManagerSettingsSecurityDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerSettingsSecurityTransactionFailedException().getStatus(), 500);

    const s1 = generateRandomBase32TotpSecret();
    const s2 = generateRandomBase32TotpSecret();
    assert.notEqual(s1, s2);
    assert.match(s1, /^[A-Z2-7]{20}$/);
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
        activeSessions: [{ id: SESS_ID, ip: '10.0.0.2' }],
        loginHistory: [{ id: 'l1', ip: '10.0.0.3' }],
      },
    }) as { format: string; data: { metadata: Record<string, unknown> } };
    assert.equal(rag.format, 'rag');
    const serialized = JSON.stringify(rag.data.metadata);
    for (const leaked of ['m@lib.com', '9999999999', 'SECRETKEY', 'otpauth://', '10.0.0.1', '10.0.0.2', 'Amit', LIB_ID]) {
      assert.equal(serialized.includes(leaked), false);
    }
    assert.equal('profile' in rag.data.metadata, false);
    assert.equal('twoFactor' in rag.data.metadata, false);
    assert.equal('activeSessions' in rag.data.metadata, false);
    assert.equal('loginHistory' in rag.data.metadata, false);
  });

  it('rejects cross-branch overview/policy with 403 and does not invent deterministic TOTP secrets on GET', async () => {
    const repo = new ManagerSettingsSecurityRepository();
    const fakeEm = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.admin_security_policies')) return [{ mfaRequired: true, sessionTimeoutMinutes: 60, maxFailedAttempts: 5, ipAllowlist: [] }];
        if (sql.includes('FROM public.user_mfa_enrollments')) return [];
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm, transaction: async (fn: (em: typeof fakeEm) => unknown) => fn(fakeEm) };
    const service = new ManagerSettingsSecurityService(fakeDs as never, repo);

    await assert.rejects(
      () => service.getSecurityOverview(LIB_ID, BR_B, { actorBranchId: BR_A, actorId: USER_ID }),
      (err: unknown) => err instanceof ManagerSettingsSecurityForbiddenException,
    );
    await assert.rejects(
      () => service.updateSecurityPolicy(LIB_ID, { branchId: BR_B, mfaRequired: true }, { actorBranchId: BR_A, actorId: USER_ID }),
      (err: unknown) => err instanceof ManagerSettingsSecurityForbiddenException,
    );
    const overview = await service.getSecurityOverview(LIB_ID, BR_A, { actorBranchId: BR_A, actorId: USER_ID });
    assert.equal(overview.data.twoFactor?.secretKey, '');
    assert.equal(overview.data.twoFactor?.qrPayload, '');
  });

  it('bumps policy revision, writes redacted audit/outbox, and invalidates auth cache AFTER commit', async () => {
    const timeline: string[] = [];
    const queries: Array<{ sql: string; params: unknown[] }> = [];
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
        if (sql.includes('UPDATE public.user_sessions')) return [{ id: SESS_ID }];
        if (sql.includes('FROM public.users') && sql.includes('FOR UPDATE')) return [{ id: USER_ID, password_hash: hashScryptPassword('OldPass123') }];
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

    await service.updateSecurityPolicy(LIB_ID, { branchId: BR_A, mfaRequired: true }, { actorId: USER_ID, actorBranchId: BR_A, actorRole: 'MANAGER' });
    assert.equal(queries.some((q) => q.sql.includes('UPDATE public.admin_security_policies') && q.sql.includes('revision = revision + 1')), true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_SECURITY_EVENTS.POLICY_UPDATED)), true);

    timeline.length = 0;
    await service.revokeSession(LIB_ID, { actorId: USER_ID, actorRole: 'MANAGER' }, SESS_ID);
    assert.deepEqual(timeline, ['txCommitted', 'invalidateSession']);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_SECURITY_EVENTS.SESSION_REVOKED)), true);

    timeline.length = 0;
    await service.changePassword(LIB_ID, { actorId: USER_ID, actorRole: 'MANAGER' }, { currentPassword: 'OldPass123', newPassword: 'NewPass456', confirmPassword: 'NewPass456' });
    assert.deepEqual(timeline, ['txCommitted', 'invalidateUser']);
    const pwAudit = queries.filter((q) => q.sql.includes('INSERT INTO public.audit_logs')).pop();
    assert.ok(pwAudit);
    assert.equal(JSON.stringify(pwAudit.params).includes('NewPass456'), false);
    assert.equal(JSON.stringify(pwAudit.params).includes('OldPass123'), false);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_SECURITY_EVENTS.PASSWORD_CHANGED)), true);
  });
});
