import assert from 'node:assert/strict';
import test from 'node:test';

import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';
import { PublicAuthSignInRole } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import { PublicAuthSignInCommandController } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-controllers/public-auth-sign-in-command.controller.js';
import {
  PublicAuthSignInAccountLockedException,
  PublicAuthSignInDatabaseUnavailableException,
  PublicAuthSignInIdempotencyConflictException,
  PublicAuthSignInInvalidCredentialsException,
  PublicAuthSignInRefreshTokenInvalidException,
  PublicAuthSignInRefreshTokenReusedException,
  PublicAuthSignInRefreshTokenRevokedException,
  PublicAuthSignInRoleNotAssignedException,
  PublicAuthSignInTransactionFailedException,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';
import { PublicAuthSignInService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in.service.js';

import type { ArgumentsHost } from '@nestjs/common';
import type { DataSource } from 'typeorm';

function createSignInDataSource(initialFailedCount = 0) {
  const attempts: Array<{ userId: string | null; status: string; reason: string | null }> = [];
  const sessions: Array<{ id: string; userId: string; status: string; expiresAt: string; sessionTokenHash: string; revokedAt: string | null; revision: number }> = [];
  const outbox: Array<{ eventType: string }> = [];
  const auditLogs: Array<{ action: string; entityType: string }> = [];
  const idempotency = new Map<string, { requestFingerprint: string; responseStatus: number; responsePayload: unknown }>();
  let failedCount = initialFailedCount;
  const passwordHash = PublicAuthSignInService.hashPassword('Secret123');

  const query = async (sql: string, params: unknown[] = []) => {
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
      outbox.push({ eventType: String(params[2]) });
      return [];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ action: String(params[3]), entityType: String(params[4]) });
      return [];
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
    if (sql.includes('COUNT(*)::int AS failed_count')) {
      return [{ failed_count: failedCount }];
    }
    if (sql.includes('FROM public.role_user_assignments')) {
      return [{ role_name: 'superadmin' }, { role_name: 'admin' }];
    }
    if (sql.includes('INSERT INTO public.user_sessions')) {
      sessions.push({
        id: String(params[0]),
        userId: String(params[1]),
        status: String(params[3]),
        expiresAt: String(params[4]),
        sessionTokenHash: String(params[5]),
        revokedAt: null,
        revision: 0,
      });
      return [];
    }
    if (sql.includes('UPDATE public.user_sessions') && sql.includes('session_token_hash = $1')) {
      const found = sessions.find((s) => s.id === String(params[2]) && s.userId === String(params[3]));
      if (found) {
        found.sessionTokenHash = String(params[0]);
        found.expiresAt = String(params[1]);
        found.revision += 1;
      }
      return [];
    }
    if (sql.includes('UPDATE public.user_sessions') && sql.includes("status = 'REVOKED'")) {
      const found = sessions.find((s) => s.id === String(params[0]) && s.userId === String(params[1]));
      if (found) {
        found.status = 'REVOKED';
        found.revokedAt = new Date().toISOString();
      }
      return [];
    }
    if (sql.includes('INSERT INTO public.user_login_attempts')) {
      const status = String(params[4]);
      if (status === 'FAILED') failedCount += 1;
      attempts.push({ userId: (params[1] as string | null) ?? null, status, reason: (params[5] as string | null) ?? null });
      return [];
    }
    return [];
  };

  const dataSource = {
    isInitialized: true,
    manager: { query },
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> {
      return fn({ query });
    },
  } as unknown as DataSource;

  return { dataSource, attempts, sessions, outbox, auditLogs };
}

test('auth-sign-in verifies password via repositories/mapper, enforces lockout & role assignment, issues JWT, and persists failed attempts', async () => {
  const { dataSource, attempts, sessions, outbox, auditLogs } = createSignInDataSource();
  const service = new PublicAuthSignInService(dataSource);
  const idemKey = '11111111-1111-4111-8111-111111111111';

  const ok = await service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }, idemKey);
  assert.equal(ok.success, true);
  assert.equal(ok.data.role, 'superadmin');
  assert.ok(ok.data.accessToken.split('.').length === 3);
  assert.ok(ok.requestId.length > 0);
  assert.equal(sessions.length, 1);
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.SIGN_IN.SESSION_CREATED'), true);
  assert.equal(auditLogs.some((e) => e.action === 'AUTH.SIGN_IN.SESSION_CREATED' && e.entityType === 'user_session'), true);

  const controller = new PublicAuthSignInCommandController(service);
  const replayed = await controller.login(undefined, idemKey, { email: 'owner@takshila.org', password: 'Secret123', role: PublicAuthSignInRole.SUPERADMIN });
  assert.equal(replayed.success, true);

  let capturedStatus = 0;
  let capturedBody: Record<string, unknown> = {};
  const filter = new PublicAuthHttpExceptionFilter();
  filter.catch(new PublicAuthSignInInvalidCredentialsException(), {
    switchToHttp: () => ({
      getRequest: () => ({ headers: { 'x-request-id': 'req-login-1' } }),
      getResponse: () => ({
        headersSent: false,
        setHeader: () => undefined,
        status: (code: number) => ({
          json: (body: Record<string, unknown>) => {
            capturedStatus = code;
            capturedBody = body;
          },
        }),
      }),
    }),
  } as unknown as ArgumentsHost);
  assert.equal(capturedStatus, 401);
  assert.equal(capturedBody.errorCode, 'AUTH.SIGN_IN.INVALID_CREDENTIALS');

  await assert.rejects(
    () => service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'admin' }, idemKey),
    (err: unknown) => err instanceof PublicAuthSignInIdempotencyConflictException,
  );

  await assert.rejects(
    () => service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'manager' }),
    (err: unknown) => err instanceof PublicAuthSignInRoleNotAssignedException,
  );
  await assert.rejects(
    () => service.login({ email: 'owner@takshila.org', password: 'WrongPassword1', role: 'superadmin' }),
    (err: unknown) => err instanceof PublicAuthSignInInvalidCredentialsException,
  );
  assert.equal(attempts.length, 3);

  const locked = createSignInDataSource(5);
  const lockedService = new PublicAuthSignInService(locked.dataSource);
  await assert.rejects(
    () => lockedService.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }),
    (err: unknown) => err instanceof PublicAuthSignInAccountLockedException,
  );

  const unconfigured = new PublicAuthSignInService();
  await assert.rejects(
    () => unconfigured.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }),
    (err: unknown) => err instanceof PublicAuthSignInDatabaseUnavailableException,
  );
});

test('auth-sign-in fails closed in production without JWT_SECRET and maps 23505 idempotency race to 409', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevJwt = process.env.JWT_SECRET;
  const prevPubJwt = process.env.PUBLIC_AUTH_JWT_SECRET;
  try {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_SECRET;
    delete process.env.PUBLIC_AUTH_JWT_SECRET;
    const { dataSource } = createSignInDataSource();
    const svc = new PublicAuthSignInService(dataSource);
    await assert.rejects(
      () => svc.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }),
      (err: unknown) => err instanceof PublicAuthSignInTransactionFailedException,
    );
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevJwt !== undefined) process.env.JWT_SECRET = prevJwt;
    if (prevPubJwt !== undefined) process.env.PUBLIC_AUTH_JWT_SECRET = prevPubJwt;
  }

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
          if (sql.includes('FROM public.role_user_assignments')) return [{ role_name: 'superadmin' }];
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

  const raceSvc = new PublicAuthSignInService(raceDs);
  await assert.rejects(
    () => raceSvc.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }, '22222222-2222-4222-8222-222222222222'),
    (err: unknown) => err instanceof PublicAuthSignInIdempotencyConflictException,
  );
});

test('auth-sign-in issues short access + 7d refresh tokens, rotates on /auth/refresh, detects reuse, and revokes on logout', async () => {
  const { dataSource, sessions, outbox } = createSignInDataSource();
  const service = new PublicAuthSignInService(dataSource);
  const controller = new PublicAuthSignInCommandController(service);

  const loginRes = await service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' });
  assert.ok(loginRes.data.accessToken.split('.').length === 3);
  assert.ok(loginRes.data.refreshToken.split('.').length === 3);
  assert.notEqual(loginRes.data.accessToken, loginRes.data.refreshToken);
  assert.ok(Date.parse(loginRes.data.refreshExpiresAt) > Date.parse(loginRes.data.expiresAt));

  const accessClaims = JSON.parse(Buffer.from(loginRes.data.accessToken.split('.')[1], 'base64url').toString('utf8')) as { tokenType: string; exp: number; iat: number };
  assert.equal(accessClaims.tokenType, 'access');
  assert.equal(accessClaims.exp - accessClaims.iat, 15 * 60);

  const refreshClaims = JSON.parse(Buffer.from(loginRes.data.refreshToken.split('.')[1], 'base64url').toString('utf8')) as { tokenType: string };
  assert.equal(refreshClaims.tokenType, 'refresh');

  await assert.rejects(
    () => service.refresh({ refreshToken: loginRes.data.accessToken }),
    (err: unknown) => err instanceof PublicAuthSignInRefreshTokenInvalidException,
  );

  const refreshIdem = '33333333-3333-4333-8333-333333333333';
  const rotated = await controller.refresh(refreshIdem, undefined, { refreshToken: loginRes.data.refreshToken });
  assert.equal(rotated.success, true);
  assert.equal(rotated.data.sessionId, loginRes.data.sessionId);
  assert.notEqual(rotated.data.refreshToken, loginRes.data.refreshToken);
  assert.equal(sessions[0].revision, 1);
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.SIGN_IN.SESSION_REFRESHED'), true);

  // Idempotent retry with same Idempotency-Key returns committed response cleanly
  const idempotentRetry = await controller.refresh(undefined, refreshIdem, { refreshToken: loginRes.data.refreshToken });
  assert.equal(idempotentRetry.data.refreshToken, rotated.data.refreshToken);

  // Replaying old refresh token with a new request revokes the entire session immediately
  await assert.rejects(
    () => service.refresh({ refreshToken: loginRes.data.refreshToken }),
    (err: unknown) => err instanceof PublicAuthSignInRefreshTokenReusedException,
  );
  assert.equal(sessions[0].status, 'REVOKED');

  await assert.rejects(
    () => service.refresh({ refreshToken: rotated.data.refreshToken }),
    (err: unknown) => err instanceof PublicAuthSignInRefreshTokenRevokedException,
  );

  // Logout revokes a fresh session
  const secondLogin = await service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'admin' });
  const logoutRes = await controller.logout({ refreshToken: secondLogin.data.refreshToken });
  assert.equal(logoutRes.data.signedOut, true);
  assert.equal(sessions[1].status, 'REVOKED');
});
