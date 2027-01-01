import assert from 'node:assert/strict';
import { createHash, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { HttpStatus, type ArgumentsHost } from '@nestjs/common';

import { AUTH_DOMAIN_EVENT_TYPES, EVENT_REGISTRY } from '@/core/event-registry.constants.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';
import { PublicAuthPasswordResetCommandController } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-controllers/public-auth-password-reset-command.controller.js';
import {
  PublicAuthPasswordResetDatabaseUnavailableException,
  PublicAuthPasswordResetIdempotencyConflictException,
  PublicAuthPasswordResetOtpAttemptsExceededException,
  PublicAuthPasswordResetOtpInvalidException,
  PublicAuthPasswordResetTransactionFailedException,
  PublicAuthPasswordResetValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-exceptions/public-auth-password-reset.exceptions.js';
import { PublicAuthPasswordResetService } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-services/public-auth-password-reset.service.js';
import { PUBLIC_AUTH_PASSWORD_RESET_MOCK_SCENARIOS } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-tests/fixtures/public-auth-password-reset-mock-scenarios.js';

import type { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import type { DataSource } from 'typeorm';

function createResetDataSource(opts?: { attemptCount?: number }) {
  const expectedDigest = createHash('sha256').update('482910').digest('hex');
  let consumed = false;
  let storedPasswordHash = '';
  let sessionsRevoked = false;
  let attemptsIncremented = false;
  let readOtpSql = '';
  let consumeSql = '';
  let incrementSql = '';
  let userLookupSql = '';
  let timeoutApplied = false;
  const lockCalls: string[] = [];
  const outbox: Array<{ eventType: string }> = [];
  const auditLogs: Array<{ action: string; entityType: string; requestId: string | null }> = [];
  const idempotency = new Map<string, { requestFingerprint: string; responseStatus: number; responsePayload: unknown }>();

  const query = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('SET LOCAL statement_timeout')) { timeoutApplied = true; return []; }
    if (sql.includes('pg_advisory_xact_lock')) { lockCalls.push(String(params[0])); return []; }
    if (sql.includes('FROM public.idempotency_keys')) {
      const hit = idempotency.get(String(params[0]));
      return hit ? [{ idempotency_key: String(params[0]), request_fingerprint: hit.requestFingerprint, response_status: hit.responseStatus, response_payload: hit.responsePayload }] : [];
    }
    if (sql.includes('INSERT INTO public.idempotency_keys')) {
      idempotency.set(String(params[2]), { requestFingerprint: String(params[3]), responseStatus: Number(params[4]), responsePayload: JSON.parse(String(params[5])) });
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) { outbox.push({ eventType: String(params[2]) }); return []; }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ action: String(params[3]), entityType: String(params[4]), requestId: params[6] ? String(params[6]) : null });
      return [];
    }
    if (sql.includes('SELECT password_hash FROM public.users')) {
      return [{ password_hash: 'old_salt:old_hash' }];
    }
    if (sql.includes('FROM public.users')) {
      userLookupSql = sql;
      return [{ id: '11111111-1111-1111-1111-111111111111' }];
    }
    if (sql.includes('UPDATE public.password_reset_otps') && sql.includes('consumed_at =')) {
      consumeSql = sql;
      consumed = true;
      return [{ id: '33333333-3333-3333-3333-333333333333' }];
    }
    if (sql.includes('UPDATE public.password_reset_otps') && sql.includes('attempt_count =')) {
      incrementSql = sql;
      attemptsIncremented = true;
      return [];
    }
    if (sql.includes('FROM public.password_reset_otps')) {
      readOtpSql = sql;
      if (!consumed && params[0] === expectedDigest) {
        return [{ id: '33333333-3333-3333-3333-333333333333', user_id: '11111111-1111-1111-1111-111111111111', attempt_count: opts?.attemptCount ?? 0, max_attempts: 5 }];
      }
      return [];
    }
    if (sql.includes('UPDATE public.users')) { storedPasswordHash = String(params[1]); return [{ id: '11111111-1111-1111-1111-111111111111' }]; }
    if (sql.includes('UPDATE public.user_sessions')) { sessionsRevoked = true; return []; }
    return [];
  };

  const dataSource = {
    isInitialized: true,
    manager: { query },
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> { return fn({ query }); },
  } as unknown as DataSource;

  return {
    dataSource, outbox, auditLogs, lockCalls,
    getPasswordHash: () => storedPasswordHash,
    wereSessionsRevoked: () => sessionsRevoked,
    wasTimeoutApplied: () => timeoutApplied,
    wasAttemptsIncremented: () => attemptsIncremented,
    getSql: () => ({ readOtpSql, consumeSql, incrementSql, userLookupSql }),
  };
}

test('auth-password-reset consumes OTP, writes async scrypt hash, revokes sessions, tolerates cache-eviction failure, and replays with X-Cache', async () => {
  const ctx = createResetDataSource();
  let invalidateCalled = 0;
  const flakyAuthCtx = { invalidateUser: async () => { invalidateCalled++; throw new Error('redis down'); } } as unknown as CoreAuthorizationContextService;
  const service = new PublicAuthPasswordResetService(ctx.dataSource, undefined, undefined, undefined, flakyAuthCtx);
  const controller = new PublicAuthPasswordResetCommandController(service);

  const key1 = '11111111-1111-4111-8111-111111111111';
  const reqId = '99999999-9999-4999-8999-999999999999';
  const h1: Record<string, string> = {};
  const h2: Record<string, string> = {};

  const ok = await controller.resetPassword(key1, undefined, { identity: ' +91 9876543210 ', otp: '482910', newPassword: 'NewPassword1' }, { setHeader: (k, v) => { h1[k] = v; } }, reqId);
  const replay = await controller.resetPassword(undefined, key1, { identity: '+919876543210', otp: '482910', newPassword: 'NewPassword1' }, { setHeader: (k, v) => { h2[k] = v; } });

  assert.equal(ok.success, true);
  assert.equal(ok.requestId, reqId);
  assert.equal(replay.success, true);
  assert.equal(h1['X-Cache'], undefined);
  assert.equal(h2['X-Cache'], 'IDEMPOTENCY_HIT');
  assert.equal(invalidateCalled, 1);
  assert.equal(ctx.wereSessionsRevoked(), true);
  assert.equal(ctx.wasTimeoutApplied(), true);
  assert.match(ctx.getSql().readOtpSql, /deleted_at IS NULL/);
  assert.match(ctx.getSql().consumeSql, /deleted_at IS NULL/);
  assert.match(ctx.getSql().userLookupSql, /\$2 <> ''/);

  const [salt, hex] = ctx.getPasswordHash().split(':');
  assert.ok(salt && hex);
  assert.equal(timingSafeEqual(scryptSync('NewPassword1', salt, 64), Buffer.from(hex, 'hex')), true);
  assert.equal(ctx.outbox.some((e) => e.eventType === 'AUTH.PASSWORD_RESET.COMPLETED'), true);
  assert.equal(ctx.outbox.some((e) => e.eventType === 'AUTH.PASSWORD_RESET.SESSIONS_REVOKED'), true);
  assert.equal(ctx.auditLogs.some((e) => e.action === 'AUTH.PASSWORD_RESET.COMPLETED' && e.requestId === reqId), true);

  // Changed password with same Idempotency-Key must return 409 Conflict.
  await assert.rejects(
    () => service.resetPassword({ identity: '+919876543210', otp: '482910', newPassword: 'OtherPassword2' }, key1),
    (err: unknown) => err instanceof PublicAuthPasswordResetIdempotencyConflictException,
  );
  // Wrong OTP with bound user increments attempts on non-deleted row.
  await assert.rejects(
    () => service.resetPassword({ identity: 'owner@takshila.org', otp: '000000', newPassword: 'NewPassword2' }),
    (err: unknown) => err instanceof PublicAuthPasswordResetOtpInvalidException,
  );
  assert.equal(ctx.wasAttemptsIncremented(), true);
  assert.match(ctx.getSql().incrementSql, /deleted_at IS NULL/);

  // Exhausted attempts, missing identity, blank/mismatched headers, blank identity, invalid DTO, missing DB.
  await assert.rejects(
    () => new PublicAuthPasswordResetService(createResetDataSource({ attemptCount: 5 }).dataSource).resetPassword({ identity: 'owner@takshila.org', otp: '482910', newPassword: 'NewPassword1' }),
    (err: unknown) => err instanceof PublicAuthPasswordResetOtpAttemptsExceededException,
  );
  await assert.rejects(() => service.resetPassword({ otp: '482910', newPassword: 'NewPassword1' }), (err: unknown) => err instanceof PublicAuthPasswordResetValidationException);
  await assert.rejects(() => service.resetPassword({ identity: 'owner@takshila.org', otp: '482910', newPassword: 'NewPassword1' }, '   '), (err: unknown) => err instanceof PublicAuthPasswordResetValidationException);
  await assert.rejects(() => service.resetPassword({ identity: '   ', otp: '482910', newPassword: 'NewPassword1' }), (err: unknown) => err instanceof PublicAuthPasswordResetValidationException);
  await assert.rejects(() => controller.resetPassword(key1, '22222222-2222-4222-8222-222222222222', { identity: 'owner@takshila.org', otp: '482910', newPassword: 'NewPassword1' }), (err: unknown) => err instanceof PublicAuthPasswordResetValidationException);
  await assert.rejects(() => service.resetPassword({ identity: 'owner@takshila.org', otp: '12345', newPassword: 'weak' }), (err: unknown) => err instanceof PublicAuthPasswordResetValidationException);
  await assert.rejects(() => new PublicAuthPasswordResetService().resetPassword({ identity: 'owner@takshila.org', otp: '482910', newPassword: 'NewPassword1' }), (err: unknown) => err instanceof PublicAuthPasswordResetDatabaseUnavailableException);
});

test('auth-password-reset maps 23505 idempotency conflict to 409, sanitizes DB errors, and holds registry/locales/mocks/filter invariants', async () => {
  const expectedDigest = createHash('sha256').update('482910').digest('hex');
  const makeRaceDs = (errFactory: () => Error): DataSource =>
    ({
      isInitialized: true,
      manager: { query: async () => [] },
      async transaction<T>(fn: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
        return fn({
          query: async (sql: string, params: unknown[] = []) => {
            if (sql.includes('FROM public.users')) return [{ id: '11111111-1111-1111-1111-111111111111' }];
            if (sql.includes('FROM public.password_reset_otps') && params[0] === expectedDigest) return [{ id: '33333333-3333-3333-3333-333333333333', user_id: '11111111-1111-1111-1111-111111111111', attempt_count: 0, max_attempts: 5 }];
            if (sql.includes('UPDATE public.password_reset_otps')) return [{ id: '33333333-3333-3333-3333-333333333333' }];
            if (sql.includes('UPDATE public.users')) return [{ id: '11111111-1111-1111-1111-111111111111' }];
            if (sql.includes('INSERT INTO public.idempotency_keys')) throw errFactory();
            return [];
          },
        });
      },
    }) as unknown as DataSource;

  await assert.rejects(
    () => new PublicAuthPasswordResetService(makeRaceDs(() => Object.assign(new Error('dup'), { code: '23505', constraint: 'uq_idempotency_keys_key' }))).resetPassword({ identity: 'owner@takshila.org', otp: '482910', newPassword: 'NewPassword1' }, '44444444-4444-4444-8444-444444444444'),
    (err: unknown) => err instanceof PublicAuthPasswordResetIdempotencyConflictException,
  );
  await assert.rejects(
    () => new PublicAuthPasswordResetService(makeRaceDs(() => new Error('secret pg detail'))).resetPassword({ identity: 'owner@takshila.org', otp: '482910', newPassword: 'NewPassword1' }, '55555555-5555-4555-8555-555555555555'),
    (err: unknown) => err instanceof PublicAuthPasswordResetTransactionFailedException,
  );

  assert.equal(AUTH_DOMAIN_EVENT_TYPES.includes('AUTH.PASSWORD_RESET.COMPLETED'), true);
  assert.equal(AUTH_DOMAIN_EVENT_TYPES.includes('AUTH.PASSWORD_RESET.SESSIONS_REVOKED'), true);
  assert.deepEqual(EVENT_REGISTRY['AUTH.PASSWORD_RESET.COMPLETED'], [1]);
  assert.deepEqual(EVENT_REGISTRY['AUTH.PASSWORD_RESET.SESSIONS_REVOKED'], [1]);

  const baseDir = 'src/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-locales';
  const enErr = JSON.parse(readFileSync(`${baseDir}/en/public-auth-password-reset-errors.json`, 'utf8')) as { AUTH: Record<string, string> };
  const hiErr = JSON.parse(readFileSync(`${baseDir}/hi/public-auth-password-reset-errors.json`, 'utf8')) as { AUTH: Record<string, string> };
  const enMsg = JSON.parse(readFileSync(`${baseDir}/en/public-auth-password-reset-messages.json`, 'utf8')) as { AUTH: Record<string, string> };
  const hiMsg = JSON.parse(readFileSync(`${baseDir}/hi/public-auth-password-reset-messages.json`, 'utf8')) as { AUTH: Record<string, string> };
  assert.ok(enErr.AUTH.PASSWORD_RESET_TRANSACTION_FAILED && hiErr.AUTH.PASSWORD_RESET_TRANSACTION_FAILED);
  assert.ok(enMsg.AUTH.PASSWORD_RESET_SUCCESS && hiMsg.AUTH.PASSWORD_RESET_SUCCESS);
  assert.equal(PUBLIC_AUTH_PASSWORD_RESET_MOCK_SCENARIOS.FORBIDDEN.statusCode, HttpStatus.FORBIDDEN);

  const capture = (ex: unknown) => {
    let status = 0;
    let body: Record<string, unknown> = {};
    new PublicAuthHttpExceptionFilter().catch(ex, {
      switchToHttp: () => ({
        getRequest: () => ({ headers: { 'x-request-id': 'req-rst-1' } }),
        getResponse: () => ({ headersSent: false, setHeader: () => undefined, status: (c: number) => ({ json: (b: Record<string, unknown>) => { status = c; body = b; } }) }),
      }),
    } as unknown as ArgumentsHost);
    return { status, body };
  };

  const invalidOtp = capture(new PublicAuthPasswordResetOtpInvalidException());
  assert.equal(invalidOtp.status, HttpStatus.UNAUTHORIZED);
  assert.equal(invalidOtp.body.errorCode, 'AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED');
  assert.equal(invalidOtp.body.messageKey, 'errors.auth_password_reset.otpInvalidOrExpired');

  const val = capture(new PublicAuthPasswordResetValidationException('bad', { otp: ['6 digits'] }));
  assert.equal(val.status, HttpStatus.BAD_REQUEST);
  assert.deepEqual(val.body.validationErrors, [{ field: 'otp', message: '6 digits' }]);
});
