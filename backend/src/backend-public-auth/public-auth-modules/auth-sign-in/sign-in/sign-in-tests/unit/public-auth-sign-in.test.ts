import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';
import { PublicAuthSignInRole } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import { PublicAuthSignInCommandController } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-controllers/public-auth-sign-in-command.controller.js';
import { isIpAllowedByPolicy, maskAttemptedEmail } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-policy.helper.js';
import {
  PublicAuthSignInAccountLockedException,
  PublicAuthSignInDatabaseUnavailableException,
  PublicAuthSignInIdempotencyConflictException,
  PublicAuthSignInInvalidCredentialsException,
  PublicAuthSignInIpNotAllowedException,
  PublicAuthSignInLibraryInactiveException,
  PublicAuthSignInRefreshTokenExpiredException,
  PublicAuthSignInRefreshTokenInvalidException,
  PublicAuthSignInRefreshTokenReusedException,
  PublicAuthSignInRefreshTokenRevokedException,
  PublicAuthSignInRoleNotAssignedException,
  PublicAuthSignInTransactionFailedException,
  PublicAuthSignInValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';
import { PublicAuthSignInService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in.service.js';
import { PUBLIC_AUTH_SIGN_IN_MOCK_SCENARIOS } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-tests/fixtures/public-auth-sign-in-mock-scenarios.js';
import { createSignInHarness } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-tests/harness/sign-in.harness.js';
import { seedPublicAuthSignIn } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-tests/harness/sign-in.seed.js';

import type { ArgumentsHost } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import type { DataSource } from 'typeorm';

function createSignInDataSource(options?: { initialFailedCount?: number; libraryActive?: boolean; libraryId?: string; events?: string[] }) {
  const attempts: Array<{ userId: string | null; status: string; reason: string | null }> = [];
  const sessions: Array<{ id: string; userId: string; status: string; expiresAt: string; sessionTokenHash: string; revokedAt: string | null; revision: number }> = [];
  const outbox: Array<{ eventType: string; payload: Record<string, unknown> }> = [];
  const auditLogs: Array<{ action: string; entityType: string; requestId: string | null }> = [];
  const idempotency = new Map<string, { requestFingerprint: string; responseStatus: number; responsePayload: unknown }>();
  const locks: string[] = [];
  let statementTimeoutApplied = false;
  let failedCount = options?.initialFailedCount ?? 0;
  const libraryActive = options?.libraryActive ?? true;
  const passwordHash = PublicAuthSignInService.hashPassword('Secret123');
  const timeline = options?.events ?? [];

  const query = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('SET LOCAL statement_timeout')) {
      statementTimeoutApplied = true;
      return [];
    }
    if (sql.includes('pg_advisory_xact_lock')) {
      locks.push(String(params[0]));
      return [];
    }
    if (sql.includes('FROM public.idempotency_keys')) {
      const hit = idempotency.get(`${String(params[1])}:${String(params[0])}`);
      return hit
        ? [{ idempotency_key: String(params[0]), request_fingerprint: hit.requestFingerprint, status: 'COMPLETED', response_status: hit.responseStatus, response_payload: hit.responsePayload }]
        : [];
    }
    if (sql.includes('INSERT INTO public.idempotency_keys')) {
      idempotency.set(`${String(params[6])}:${String(params[2])}`, {
        requestFingerprint: String(params[3]),
        responseStatus: Number(params[4]),
        responsePayload: JSON.parse(String(params[5])),
      });
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) {
      outbox.push({ eventType: String(params[2]), payload: JSON.parse(String(params[4])) as Record<string, unknown> });
      return [];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ action: String(params[3]), entityType: String(params[4]), requestId: (params[6] as string | null) ?? null });
      return [];
    }
    if (sql.includes('FROM public.libraries')) {
      return libraryActive ? [{ id: String(params[0]) }] : [];
    }
    if (sql.includes('FROM public.user_sessions s')) {
      const found = sessions.find((s) => s.id === String(params[0]) && s.userId === String(params[1]));
      return found
        ? [{
            session_id: found.id,
            user_id: found.userId,
            session_status: found.status,
            revoked_at: found.revokedAt,
            expires_at: found.expiresAt,
            session_token_hash: found.sessionTokenHash,
            revision: found.revision,
            email: 'owner@takshila.org',
            display_name: 'Aarav Mehta',
            user_status: 'ACTIVE',
            is_temporary_password: false,
          }]
        : [];
    }
    if (sql.includes('FROM public.users')) {
      if (params[0] === 'owner@takshila.org') {
        return [{ id: '11111111-1111-1111-1111-111111111111', email: 'owner@takshila.org', display_name: 'Aarav Mehta', password_hash: passwordHash, status: 'ACTIVE' }];
      }
      return [];
    }
    if (sql.includes('COUNT(*)::int AS failed_count')) return [{ failed_count: failedCount }];
    if (sql.includes('FROM public.role_user_assignments') && sql.includes('rua.library_id')) {
      return options?.libraryId ? [{ library_id: options.libraryId, branch_id: null }] : [];
    }
    if (sql.includes('FROM public.role_user_assignments') && sql.includes('permission_key')) return [];
    if (sql.includes('FROM public.role_user_assignments')) {
      return [{ role_name: 'superadmin' }, { role_name: 'admin' }];
    }
    if (sql.includes('INSERT INTO public.user_sessions')) {
      sessions.push({
        id: String(params[0]), userId: String(params[1]), status: String(params[5]),
        expiresAt: String(params[6]), sessionTokenHash: String(params[7]), revokedAt: null, revision: 0,
      });
      return [];
    }
    if (sql.includes('UPDATE public.user_sessions') && sql.includes('session_token_hash = $1')) {
      const found = sessions.find((s) => s.id === String(params[2]) && s.userId === String(params[3]) && s.status === 'ACTIVE');
      if (!found) return [];
      found.sessionTokenHash = String(params[0]);
      found.expiresAt = String(params[1]);
      found.revision += 1;
      return [{ id: found.id }];
    }
    if (sql.includes('UPDATE public.user_sessions') && sql.includes("status = 'REVOKED'")) {
      const found = sessions.find((s) => s.id === String(params[0]) && s.userId === String(params[1]) && s.status !== 'REVOKED');
      if (!found) return [];
      found.status = 'REVOKED';
      found.revokedAt = new Date().toISOString();
      return [{ id: found.id }];
    }
    if (sql.includes('INSERT INTO public.user_login_attempts')) {
      const status = String(params[7]);
      if (status === 'FAILED') failedCount += 1;
      attempts.push({ userId: (params[1] as string | null) ?? null, status, reason: (params[8] as string | null) ?? null });
      return [];
    }
    return [];
  };

  const dataSource = {
    isInitialized: true,
    manager: { query },
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> {
      const out = await fn({ query });
      timeline.push('txCommitted');
      return out;
    },
  } as unknown as DataSource;

  return { dataSource, attempts, sessions, outbox, auditLogs, locks, timeline, wasTimeoutApplied: () => statementTimeoutApplied };
}

test('auth-sign-in verifies password, enforces lockout/role/library, scrubs LOGIN_FAILED PII, warms cache post-commit, and replays with headers', async () => {
  const timeline: string[] = [];
  const authContext = {
    warmAfterLogin: async () => { timeline.push('warmAfterLogin'); },
    invalidateSession: async () => { timeline.push('invalidateSession'); },
  } as unknown as CoreAuthorizationContextService;

  const { dataSource, attempts, sessions, outbox, auditLogs, locks, wasTimeoutApplied } = createSignInDataSource({ events: timeline });
  const service = new PublicAuthSignInService(dataSource, undefined, undefined, undefined, undefined, authContext);
  const idemKey = '11111111-1111-4111-8111-111111111111';
  const reqId = '99999999-9999-4999-8999-999999999999';

  const ok = await service.login({ email: '  owner@takshila.org  ', password: 'Secret123', role: 'superadmin' }, idemKey, { requestId: reqId });
  assert.equal(ok.success, true);
  assert.equal(ok.requestId, reqId);
  assert.equal(wasTimeoutApplied(), true);
  assert.ok(locks.length >= 2);
  assert.deepEqual(timeline, ['txCommitted', 'warmAfterLogin']);
  assert.equal(sessions.length, 1);
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.SIGN_IN.SESSION_CREATED'), true);
  assert.equal(auditLogs.some((e) => e.action === 'AUTH.SIGN_IN.SESSION_CREATED' && e.requestId === reqId), true);

  const controller = new PublicAuthSignInCommandController(service);
  // Pre-existing security hardening: never replay redacted token placeholders as a 200 login session.
  await assert.rejects(
    () => controller.login(idemKey, idemKey, { email: 'owner@takshila.org', password: 'Secret123', role: PublicAuthSignInRole.SUPERADMIN }),
    (err: unknown) => err instanceof PublicAuthSignInIdempotencyConflictException,
  );

  // Conflicting & blank headers rejected with 400
  await assert.rejects(
    () => controller.login(idemKey, '22222222-2222-4222-8222-222222222222', { email: 'owner@takshila.org', password: 'Secret123', role: PublicAuthSignInRole.SUPERADMIN }),
    (err: unknown) => err instanceof PublicAuthSignInValidationException,
  );
  await assert.rejects(
    () => service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }, '   '),
    (err: unknown) => err instanceof PublicAuthSignInValidationException,
  );

  // Same key with changed password OR changed role must return 409 conflict
  await assert.rejects(
    () => service.login({ email: 'owner@takshila.org', password: 'WrongPassword9', role: 'superadmin' }, idemKey),
    (err: unknown) => err instanceof PublicAuthSignInIdempotencyConflictException,
  );
  await assert.rejects(
    () => service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'admin' }, idemKey),
    (err: unknown) => err instanceof PublicAuthSignInIdempotencyConflictException,
  );

  // Suspended library blocks non-superadmin login with explicit AUTH.LIBRARY_INACTIVE
  const suspended = createSignInDataSource({ libraryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', libraryActive: false });
  const suspendedSvc = new PublicAuthSignInService(suspended.dataSource);
  await assert.rejects(
    () => suspendedSvc.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'admin' }),
    (err: unknown) => err instanceof PublicAuthSignInLibraryInactiveException && err.errorCode === 'AUTH.LIBRARY_INACTIVE' && err.getStatus() === 403,
  );

  // Failed attempt scrubs raw email from LOGIN_FAILED outbox event
  await assert.rejects(
    () => service.login({ email: 'owner@takshila.org', password: 'WrongPassword1', role: 'superadmin' }),
    (err: unknown) => err instanceof PublicAuthSignInInvalidCredentialsException,
  );
  const failedEvent = outbox.find((e) => e.eventType === 'AUTH.SIGN_IN.LOGIN_FAILED');
  assert.ok(failedEvent);
  assert.equal('email' in failedEvent.payload, false);
  assert.ok(typeof failedEvent.payload.emailSha256 === 'string' && failedEvent.payload.emailSha256.length === 64);

  // Exception filter preserves errorCode & messageKey
  let capturedStatus = 0;
  let capturedBody: Record<string, unknown> = {};
  new PublicAuthHttpExceptionFilter().catch(new PublicAuthSignInInvalidCredentialsException(), {
    switchToHttp: () => ({
      getRequest: () => ({ headers: { 'x-request-id': 'req-login-1' } }),
      getResponse: () => ({
        headersSent: false,
        setHeader: () => undefined,
        status: (code: number) => ({ json: (body: Record<string, unknown>) => { capturedStatus = code; capturedBody = body; } }),
      }),
    }),
  } as unknown as ArgumentsHost);
  assert.equal(capturedStatus, 401);
  assert.equal(capturedBody.errorCode, 'AUTH.SIGN_IN.INVALID_CREDENTIALS');
  assert.equal(capturedBody.messageKey, 'errors.auth_sign_in.invalidCredentials');

  assert.ok(attempts.length >= 2);
  const locked = createSignInDataSource({ initialFailedCount: 5 });
  await assert.rejects(
    () => new PublicAuthSignInService(locked.dataSource).login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }),
    (err: unknown) => err instanceof PublicAuthSignInAccountLockedException,
  );
  await assert.rejects(
    () => new PublicAuthSignInService().login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }),
    (err: unknown) => err instanceof PublicAuthSignInDatabaseUnavailableException,
  );
});

test('auth-sign-in fails closed in production via ConfigService without JWT_SECRET and maps 23505 idempotency race to 409', async () => {
  const prodConfig = { get: (k: string) => (k === 'NODE_ENV' ? 'production' : undefined) } as unknown as ConfigService;
  const { dataSource } = createSignInDataSource();
  await assert.rejects(
    () => new PublicAuthSignInService(dataSource, undefined, undefined, undefined, prodConfig).login({
      email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin',
    }),
    (err: unknown) => err instanceof PublicAuthSignInTransactionFailedException,
  );

  const passwordHash = PublicAuthSignInService.hashPassword('Secret123');
  const raceDs = {
    isInitialized: true,
    manager: { query: async () => [] },
    async transaction<T>(fn: (manager: { query: (sql: string) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
      return fn({
        query: async (sql: string) => {
          if (sql.includes('FROM public.users')) {
            return [{ id: '11111111-1111-1111-1111-111111111111', email: 'owner@takshila.org', display_name: 'Aarav Mehta', password_hash: passwordHash, status: 'ACTIVE' }];
          }
          if (sql.includes('COUNT(*)::int AS failed_count')) return [{ failed_count: 0 }];
          if (sql.includes('FROM public.role_user_assignments') && !sql.includes('library_id') && !sql.includes('permission_key')) {
            return [{ role_name: 'superadmin' }];
          }
          if (sql.includes('INSERT INTO public.idempotency_keys')) {
            const err = new Error('duplicate key') as Error & { code: string; constraint: string };
            err.code = '23505';
            err.constraint = 'uq_idempotency_keys_key';
            throw err;
          }
          return [];
        },
      });
    },
  } as unknown as DataSource;

  await assert.rejects(
    () => new PublicAuthSignInService(raceDs).login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }, '22222222-2222-4222-8222-222222222222'),
    (err: unknown) => err instanceof PublicAuthSignInIdempotencyConflictException,
  );
});

test('auth-sign-in rotates refresh tokens, audits reuse revocation, emits SESSION_REVOKED on reuse & logout, and passes harness/mocks', async () => {
  const { dataSource, sessions, outbox, auditLogs } = createSignInDataSource();
  const harness = createSignInHarness(dataSource);
  assert.equal(seedPublicAuthSignIn().length, 1);
  assert.equal(Object.keys(PUBLIC_AUTH_SIGN_IN_MOCK_SCENARIOS).length, 8);
  assert.ok(PUBLIC_AUTH_SIGN_IN_MOCK_SCENARIOS.ACTIVE.body.data.refreshToken);
  assert.equal(PUBLIC_AUTH_SIGN_IN_MOCK_SCENARIOS.SERVER_500.body.errorCode, 'AUTH.SIGN_IN.TRANSACTION_FAILED');

  const controller = new PublicAuthSignInCommandController(harness.service);
  const loginRes = await harness.service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' });
  const accessClaims = JSON.parse(Buffer.from(loginRes.data.accessToken.split('.')[1], 'base64url').toString('utf8')) as { tokenType: string; exp: number; iat: number };
  assert.equal(accessClaims.tokenType, 'access');
  assert.equal(accessClaims.exp - accessClaims.iat, 15 * 60);

  await assert.rejects(
    () => harness.service.refresh({ refreshToken: loginRes.data.accessToken }),
    (err: unknown) => err instanceof PublicAuthSignInRefreshTokenInvalidException,
  );

  const refreshIdem = '33333333-3333-4333-8333-333333333333';
  const rotated = await controller.refresh(refreshIdem, undefined, { refreshToken: loginRes.data.refreshToken });
  assert.notEqual(rotated.data.refreshToken, loginRes.data.refreshToken);
  assert.equal(sessions[0].revision, 1);
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.SIGN_IN.SESSION_REFRESHED'), true);
  assert.equal(auditLogs.some((e) => e.action === 'AUTH.SIGN_IN.SESSION_REFRESHED'), true);

  // Pre-existing security hardening: never replay redacted token placeholders as a 200 refresh session.
  await assert.rejects(
    () => controller.refresh(refreshIdem, refreshIdem, { refreshToken: loginRes.data.refreshToken }),
    (err: unknown) => err instanceof PublicAuthSignInIdempotencyConflictException,
  );

  // Reuse old token -> revoke session + emit SESSION_REVOKED + write REFRESH_TOKEN_REUSED audit log
  await assert.rejects(
    () => harness.service.refresh({ refreshToken: loginRes.data.refreshToken }),
    (err: unknown) => err instanceof PublicAuthSignInRefreshTokenReusedException,
  );
  assert.equal(sessions[0].status, 'REVOKED');
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.SIGN_IN.SESSION_REVOKED' && e.payload.reason === 'REFRESH_TOKEN_REUSED'), true);
  assert.equal(auditLogs.some((e) => e.action === 'AUTH.SIGN_IN.REFRESH_TOKEN_REUSED'), true);

  await assert.rejects(
    () => harness.service.refresh({ refreshToken: rotated.data.refreshToken }),
    (err: unknown) => err instanceof PublicAuthSignInRefreshTokenRevokedException,
  );

  // Logout emits SESSION_REVOKED + audit log once
  const secondLogin = await harness.service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'admin' });
  const logoutRes = await controller.logout({ refreshToken: secondLogin.data.refreshToken });
  assert.equal(logoutRes.data.signedOut, true);
  assert.equal(sessions[1].status, 'REVOKED');
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.SIGN_IN.SESSION_REVOKED' && e.payload.reason === 'LOGOUT'), true);
  assert.equal(auditLogs.some((e) => e.action === 'AUTH.SIGN_IN.SESSION_REVOKED'), true);

  const localeDir = 'src/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-locales';
  const enErr = JSON.parse(readFileSync(`${localeDir}/en/public-auth-sign-in-errors.json`, 'utf8')) as { AUTH: Record<string, string> };
  const hiErr = JSON.parse(readFileSync(`${localeDir}/hi/public-auth-sign-in-errors.json`, 'utf8')) as { AUTH: Record<string, string> };
  const enMsg = JSON.parse(readFileSync(`${localeDir}/en/public-auth-sign-in-messages.json`, 'utf8')) as { AUTH: Record<string, string> };
  const hiMsg = JSON.parse(readFileSync(`${localeDir}/hi/public-auth-sign-in-messages.json`, 'utf8')) as { AUTH: Record<string, string> };
  assert.deepEqual(Object.keys(enErr.AUTH).sort(), Object.keys(hiErr.AUTH).sort());
  assert.deepEqual(Object.keys(enMsg.AUTH).sort(), Object.keys(hiMsg.AUTH).sort());
  assert.ok(enErr.AUTH.SIGN_IN_TRANSACTION_FAILED && hiErr.AUTH.SIGN_IN_TRANSACTION_FAILED);
});

test('auth-sign-in enforces policy only after role check, uses IP_NOT_ALLOWED, floors maxFailedAttempts at 3, handles 42P01, and enforces refresh sessionTimeoutMinutes', async () => {
  const passwordHash = PublicAuthSignInService.hashPassword('Secret123');
  let policyCalls = 0;
  let startedAtIso = new Date().toISOString();
  let throw42P01 = false;
  let policyRow = { mfa_required: false, session_timeout_minutes: 30, max_failed_attempts: 1, ip_allowlist: ['203.0.113.0/24'] };
  const sessions = new Map<string, { id: string; userId: string; status: string; expiresAt: string; sessionTokenHash: string; revision: number }>();

  const query = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('FROM public.users')) {
      return [{ id: '11111111-1111-1111-1111-111111111111', email: 'admin@lib.in', display_name: 'Admin', password_hash: passwordHash, status: 'ACTIVE' }];
    }
    if (sql.includes('COUNT(*)::int AS failed_count')) return [{ failed_count: 1 }];
    if (sql.includes('FROM public.role_user_assignments') && sql.includes('rua.library_id')) {
      return [{ library_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', branch_id: null }];
    }
    if (sql.includes('FROM public.role_user_assignments') && sql.includes('permission_key')) return [];
    if (sql.includes('FROM public.role_user_assignments')) return [{ role_name: 'admin' }];
    if (sql.includes('FROM public.admin_security_policies')) {
      policyCalls += 1;
      if (throw42P01) {
        const err = new Error('relation does not exist') as Error & { code: string };
        err.code = '42P01';
        throw err;
      }
      return [policyRow];
    }
    if (sql.includes('FROM public.libraries')) return [{ id: String(params[0]) }];
    if (sql.includes('INSERT INTO public.user_sessions')) {
      sessions.set(String(params[0]), { id: String(params[0]), userId: String(params[1]), status: 'ACTIVE', expiresAt: String(params[4]), sessionTokenHash: String(params[5]), revision: 0 });
      return [];
    }
    if (sql.includes('FROM public.user_sessions s')) {
      const s = sessions.get(String(params[0]));
      return s ? [{ session_id: s.id, user_id: s.userId, session_status: s.status, revoked_at: null, started_at: startedAtIso, created_at: startedAtIso, expires_at: s.expiresAt, session_token_hash: s.sessionTokenHash, revision: s.revision, email: 'admin@lib.in', display_name: 'Admin', user_status: 'ACTIVE', is_temporary_password: false }] : [];
    }
    return [];
  };
  const ds = { isInitialized: true, manager: { query }, transaction: async <T>(fn: (m: { query: typeof query }) => Promise<T>) => fn({ query }) } as unknown as DataSource;
  const svc = new PublicAuthSignInService(ds);

  await assert.rejects(() => svc.login({ email: 'admin@lib.in', password: 'Wrong', role: 'admin' }), PublicAuthSignInInvalidCredentialsException);
  await assert.rejects(() => svc.login({ email: 'admin@lib.in', password: 'Secret123', role: 'superadmin' }), PublicAuthSignInRoleNotAssignedException);
  assert.equal(policyCalls, 0);

  await assert.rejects(
    () => svc.login({ email: 'admin@lib.in', password: 'Secret123', role: 'admin' }, undefined, { ipAddress: '198.51.100.9' }),
    (err: unknown) => err instanceof PublicAuthSignInIpNotAllowedException && err.getStatus() === 403 && err.errorCode === 'AUTH.SIGN_IN.IP_NOT_ALLOWED',
  );
  const ok = await svc.login({ email: 'admin@lib.in', password: 'Secret123', role: 'admin' }, undefined, { ipAddress: '203.0.113.42' });
  assert.equal(ok.success, true);

  startedAtIso = new Date(Date.now() - 45 * 60_000).toISOString();
  await assert.rejects(() => svc.refresh({ refreshToken: ok.data.refreshToken }), PublicAuthSignInRefreshTokenExpiredException);

  throw42P01 = true;
  policyRow = { mfa_required: false, session_timeout_minutes: 30, max_failed_attempts: 1, ip_allowlist: ['203.0.113.0/24'] };
  const okNoPolicyTable = await svc.login({ email: 'admin@lib.in', password: 'Secret123', role: 'admin' }, undefined, { ipAddress: '198.51.100.9' });
  assert.equal(okNoPolicyTable.success, true);
});

test('auth-sign-in policy helper enforces tenant IP allowlist CIDR rules and masks emails safely', () => {
  assert.equal(isIpAllowedByPolicy(undefined, []), true);
  assert.equal(isIpAllowedByPolicy('203.0.113.42', ['203.0.113.0/24']), true);
  assert.equal(isIpAllowedByPolicy('::ffff:203.0.113.42', ['203.0.113.42']), true);
  assert.equal(isIpAllowedByPolicy('198.51.100.5', ['203.0.113.0/24']), false);
  assert.equal(isIpAllowedByPolicy(undefined, ['203.0.113.0/24']), false);
  assert.equal(isIpAllowedByPolicy('2001:db8:abcd::1', ['2001:db8::/32']), true);
  assert.equal(isIpAllowedByPolicy('2001:0db8::0001', ['2001:db8::1']), true);
  assert.equal(isIpAllowedByPolicy('2001:db9::1', ['2001:db8::/32']), false);
  assert.equal(maskAttemptedEmail('Rahul.Sharma@Library.in'), 'ra***@library.in');
  assert.equal(maskAttemptedEmail('invalid'), '***');
});

test('auth-sign-in includes public.libraries.timezone and falls back to Asia/Kolkata', async () => {
  const passwordHash = PublicAuthSignInService.hashPassword('Secret123');
  let customTz: string | null = 'America/New_York';
  const query = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('FROM public.users')) {
      return [{ id: '11111111-1111-1111-1111-111111111111', email: 'mgr@lib.in', display_name: 'Mgr', password_hash: passwordHash, status: 'ACTIVE' }];
    }
    if (sql.includes('COUNT(*)::int AS failed_count')) return [{ failed_count: 0 }];
    if (sql.includes('FROM public.role_user_assignments') && sql.includes('rua.library_id')) {
      return [{ library_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', branch_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' }];
    }
    if (sql.includes('FROM public.role_user_assignments') && sql.includes('permission_key')) return [];
    if (sql.includes('FROM public.role_user_assignments')) return [{ role_name: 'manager' }];
    if (sql.includes('FROM public.libraries') && sql.includes('timezone')) {
      return [{ timezone: customTz }];
    }
    if (sql.includes('FROM public.libraries')) return [{ id: String(params[0]) }];
    return [];
  };
  const ds = { isInitialized: true, manager: { query }, transaction: async <T>(fn: (m: { query: typeof query }) => Promise<T>) => fn({ query }) } as unknown as DataSource;
  const svc = new PublicAuthSignInService(ds);

  const withTz = await svc.login({ email: 'mgr@lib.in', password: 'Secret123', role: 'manager' });
  assert.equal(withTz.data.timezone, 'America/New_York');

  customTz = null;
  const fallbackTz = await svc.login({ email: 'mgr@lib.in', password: 'Secret123', role: 'manager' });
  assert.equal(fallbackTz.data.timezone, 'Asia/Kolkata');
});

test('auth-sign-in supports unified email+password login with deterministic server-side role resolution and no role leak', async () => {
  const passwordHash = PublicAuthSignInService.hashPassword('Secret123');
  const makeRoleDs = (roles: string[], libraryActive = true) => {
    const query = async (sql: string, params: unknown[] = []) => {
      if (sql.includes('FROM public.users')) {
        if (params[0] === 'user@lib.in') {
          return [{ id: '11111111-1111-1111-1111-111111111111', email: 'user@lib.in', display_name: 'Unified User', password_hash: passwordHash, status: 'ACTIVE' }];
        }
        return [];
      }
      if (sql.includes('COUNT(*)::int AS failed_count')) return [{ failed_count: 0 }];
      if (sql.includes('FROM public.role_user_assignments') && sql.includes('rua.library_id')) {
        return [{ library_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', branch_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' }];
      }
      if (sql.includes('FROM public.role_user_assignments') && sql.includes('permission_key')) return [];
      if (sql.includes('FROM public.role_user_assignments')) {
        return roles.map((role_name) => ({ role_name }));
      }
      if (sql.includes('FROM public.libraries') && !sql.includes('timezone')) {
        return libraryActive ? [{ id: String(params[0]) }] : [];
      }
      return [];
    };
    return {
      isInitialized: true,
      manager: { query },
      transaction: async <T>(fn: (m: { query: typeof query }) => Promise<T>) => fn({ query }),
    } as unknown as DataSource;
  };

  // Auto-detects each single role without client supplying `role`
  for (const role of ['superadmin', 'admin', 'manager'] as const) {
    const svc = new PublicAuthSignInService(makeRoleDs([role]));
    const res = await svc.login({ email: 'user@lib.in', password: 'Secret123' });
    assert.equal(res.success, true);
    assert.equal(res.data.role, role);
  }

  // Deterministic precedence for multi-role accounts: superadmin > admin > manager
  const multiSvc = new PublicAuthSignInService(makeRoleDs(['manager', 'admin', 'superadmin']));
  assert.equal((await multiSvc.login({ email: 'user@lib.in', password: 'Secret123' })).data.role, 'superadmin');
  const adminManagerSvc = new PublicAuthSignInService(makeRoleDs(['manager', 'admin']));
  assert.equal((await adminManagerSvc.login({ email: 'user@lib.in', password: 'Secret123' })).data.role, 'admin');

  // Wrong password returns INVALID_CREDENTIALS before role resolution (no role enumeration)
  await assert.rejects(
    () => new PublicAuthSignInService(makeRoleDs([])).login({ email: 'user@lib.in', password: 'WrongPassword1' }),
    (err: unknown) => err instanceof PublicAuthSignInInvalidCredentialsException,
  );

  // Valid password with no recognized roles returns 403 ROLE_NOT_ASSIGNED
  await assert.rejects(
    () => new PublicAuthSignInService(makeRoleDs(['student'])).login({ email: 'user@lib.in', password: 'Secret123' }),
    (err: unknown) => err instanceof PublicAuthSignInRoleNotAssignedException && err.getStatus() === 403,
  );

  // Explicit wrong role still rejected
  await assert.rejects(
    () => new PublicAuthSignInService(makeRoleDs(['manager'])).login({ email: 'user@lib.in', password: 'Secret123', role: 'admin' }),
    (err: unknown) => err instanceof PublicAuthSignInRoleNotAssignedException,
  );

  // Suspended library still blocks auto-detected non-superadmin
  await assert.rejects(
    () => new PublicAuthSignInService(makeRoleDs(['admin'], false)).login({ email: 'user@lib.in', password: 'Secret123' }),
    (err: unknown) => err instanceof PublicAuthSignInLibraryInactiveException && err.getStatus() === 403,
  );

  // Idempotency key fingerprint distinguishes omitted role ('AUTO') from explicit role ('superadmin')
  const { dataSource } = createSignInDataSource();
  const idemSvc = new PublicAuthSignInService(dataSource);
  const idemKey = '44444444-4444-4444-8444-444444444444';
  const autoRes = await idemSvc.login({ email: 'owner@takshila.org', password: 'Secret123' }, idemKey);
  assert.equal(autoRes.data.role, 'superadmin');
  await assert.rejects(
    () => idemSvc.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }, idemKey),
    (err: unknown) => err instanceof PublicAuthSignInIdempotencyConflictException,
  );
});
