import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { HttpStatus, type ArgumentsHost } from '@nestjs/common';

import { AUTH_DOMAIN_EVENT_TYPES, EVENT_REGISTRY } from '@/core/event-registry.constants.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';
import { PublicAuthPasswordRecoveryCommandController } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-controllers/public-auth-password-recovery-command.controller.js';
import {
  PublicAuthPasswordRecoveryDatabaseUnavailableException,
  PublicAuthPasswordRecoveryIdempotencyConflictException,
  PublicAuthPasswordRecoveryTransactionFailedException,
  PublicAuthPasswordRecoveryValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-exceptions/public-auth-password-recovery.exceptions.js';
import { PublicAuthPasswordRecoveryCreateOtpsTable1796600000002 } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-migrations/1796600000002-PublicAuthPasswordRecovery-CreateOtpsTable.js';
import { PublicAuthPasswordRecoveryService } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-services/public-auth-password-recovery.service.js';
import { PUBLIC_AUTH_PASSWORD_RECOVERY_MOCK_SCENARIOS } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-tests/fixtures/public-auth-password-recovery-mock-scenarios.js';

import type { DataSource } from 'typeorm';

function createRecoveryDataSource() {
  const insertedOtps: unknown[] = [];
  const outbox: Array<{ eventType: string; payload: Record<string, unknown> }> = [];
  const auditLogs: Array<{ action: string; entityType: string; requestId: string | null }> = [];
  const idempotency = new Map<string, { actorId: string; requestFingerprint: string; responseStatus: number; responsePayload: unknown }>();
  const lockCalls: string[] = [];
  let revokeSql = '';
  let userMatchSql = '';
  let timeoutApplied = false;

  const query = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('SET LOCAL statement_timeout')) {
      timeoutApplied = true;
      return [];
    }
    if (sql.includes('pg_advisory_xact_lock')) {
      lockCalls.push(String(params[0]));
      return [];
    }
    if (sql.includes('UPDATE public.password_reset_otps')) {
      revokeSql = sql;
      return [];
    }
    if (sql.includes('FROM public.idempotency_keys')) {
      const hit = idempotency.get(String(params[0]));
      return hit
        ? [{ idempotency_key: String(params[0]), request_fingerprint: hit.requestFingerprint, response_status: hit.responseStatus, response_payload: hit.responsePayload }]
        : [];
    }
    if (sql.includes('INSERT INTO public.idempotency_keys')) {
      assert.notEqual(String(params[1]), '00000000-0000-0000-0000-000000000000');
      idempotency.set(String(params[2]), {
        actorId: String(params[1]),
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
      auditLogs.push({ action: String(params[3]), entityType: String(params[4]), requestId: params[6] ? String(params[6]) : null });
      return [];
    }
    if (sql.includes('FROM public.users')) {
      userMatchSql = sql;
      if (params[0] === 'owner@takshila.org') return [{ id: '11111111-1111-1111-1111-111111111111', channel: 'EMAIL' }];
      if (params[1] === '+919876543210') return [{ id: '22222222-2222-2222-2222-222222222222', channel: 'PHONE' }];
      return [];
    }
    if (sql.includes('INSERT INTO public.password_reset_otps')) {
      insertedOtps.push(params);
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

  return {
    dataSource,
    insertedOtps,
    outbox,
    auditLogs,
    idempotency,
    lockCalls,
    getRevokeSql: () => revokeSql,
    getUserMatchSql: () => userMatchSql,
    wasTimeoutApplied: () => timeoutApplied,
  };
}

test('auth-password-recovery persists OTP + outbox + audit requestId, canonicalizes phone replay, sets X-Cache, and stays enumeration-safe', async () => {
  const ctx = createRecoveryDataSource();
  const service = new PublicAuthPasswordRecoveryService(ctx.dataSource);
  const controller = new PublicAuthPasswordRecoveryCommandController(service);

  const key1 = '11111111-1111-4111-8111-111111111111';
  const key2 = '22222222-2222-4222-8222-222222222222';
  const keyPhone = '44444444-4444-4444-8444-444444444444';
  const reqId = '99999999-9999-4999-8999-999999999999';

  const headers1: Record<string, string> = {};
  const headers2: Record<string, string> = {};
  const known = await controller.requestRecovery(key1, undefined, { identity: ' Owner@Takshila.org ' }, { setHeader: (k, v) => { headers1[k] = v; } }, reqId);
  const replay = await controller.requestRecovery(undefined, key1, { identity: 'owner@takshila.org' }, { setHeader: (k, v) => { headers2[k] = v; } });
  const unknown = await service.requestRecovery({ identity: 'nobody@unknown.org' }, key2);

  assert.equal(known.success, true);
  assert.equal(known.requestId, reqId);
  assert.equal(headers1['X-Cache'], undefined);
  assert.equal(headers2['X-Cache'], 'IDEMPOTENCY_HIT');
  assert.equal(replay.success, true);
  assert.equal(unknown.success, true);
  assert.equal(known.message, unknown.message);
  assert.equal(ctx.insertedOtps.length, 1);
  assert.equal(ctx.wasTimeoutApplied(), true);
  assert.match(ctx.getRevokeSql(), /deleted_at IS NULL/);
  assert.match(ctx.getUserMatchSql(), /\$2 <> ''/);
  assert.equal(ctx.outbox.some((e) => e.eventType === 'AUTH.PASSWORD_RECOVERY.OTP_ISSUED' && !('otp' in e.payload)), true);
  assert.equal(ctx.auditLogs.some((e) => e.action === 'AUTH.PASSWORD_RECOVERY.OTP_ISSUED' && e.entityType === 'password_reset_otp' && e.requestId === reqId), true);
  // Unmatched users persist actor_id = NULL idempotency rows for anti-enumeration + Rule 103 parity.
  assert.equal(ctx.idempotency.has(key2), true);
  await assert.rejects(
    () => service.requestRecovery({ identity: 'other-missing@takshila.org' }, key2),
    (err: unknown) => err instanceof PublicAuthPasswordRecoveryIdempotencyConflictException,
  );

  // Equivalent phone with vs without space must replay cleanly (not false 409) and share identical lock key.
  await service.requestRecovery({ identity: '+91 9876543210' }, keyPhone);
  let phoneReplay = false;
  await service.requestRecovery({ identity: '+919876543210' }, keyPhone, { onReplay: () => { phoneReplay = true; } });
  assert.equal(phoneReplay, true);
  assert.equal(ctx.lockCalls.filter((k) => k === 'auth:recovery:id:+919876543210').length, 2);

  await assert.rejects(
    () => service.requestRecovery({ identity: 'other@takshila.org' }, key1),
    (err: unknown) => err instanceof PublicAuthPasswordRecoveryIdempotencyConflictException,
  );
  await assert.rejects(() => service.requestRecovery({ identity: 'owner@takshila.org' }, '   '), (err: unknown) => err instanceof PublicAuthPasswordRecoveryValidationException);
  await assert.rejects(() => controller.requestRecovery(key1, key2, { identity: 'owner@takshila.org' }), (err: unknown) => err instanceof PublicAuthPasswordRecoveryValidationException);
  await assert.rejects(() => new PublicAuthPasswordRecoveryService().requestRecovery({ identity: 'owner@takshila.org' }, key1), (err: unknown) => err instanceof PublicAuthPasswordRecoveryDatabaseUnavailableException);
});

test('auth-password-recovery maps 23505 idempotency conflict to 409 and unexpected DB errors to sanitized 500', async () => {
  const makeRaceDs = (errFactory: () => Error): DataSource =>
    ({
      isInitialized: true,
      manager: { query: async () => [] },
      async transaction<T>(fn: (manager: { query: (sql: string) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
        return fn({
          query: async (sql: string) => {
            if (sql.includes('FROM public.users')) return [{ id: '11111111-1111-1111-1111-111111111111', channel: 'EMAIL' }];
            if (sql.includes('INSERT INTO public.idempotency_keys')) throw errFactory();
            return [];
          },
        });
      },
    }) as unknown as DataSource;

  await assert.rejects(
    () => new PublicAuthPasswordRecoveryService(makeRaceDs(() => Object.assign(new Error('dup'), { code: '23505', constraint: 'uq_idempotency_keys_key' }))).requestRecovery({ identity: 'owner@takshila.org' }, '33333333-3333-4333-8333-333333333333'),
    (err: unknown) => err instanceof PublicAuthPasswordRecoveryIdempotencyConflictException,
  );
  await assert.rejects(
    () => new PublicAuthPasswordRecoveryService(makeRaceDs(() => new Error('secret pg detail'))).requestRecovery({ identity: 'owner@takshila.org' }, '55555555-5555-4555-8555-555555555555'),
    (err: unknown) => err instanceof PublicAuthPasswordRecoveryTransactionFailedException,
  );
});

test('auth-password-recovery migration, event registry, EN/HI locales, 8-state mocks, and filter envelopes hold', async () => {
  const executedSql: string[] = [];
  const migration = new PublicAuthPasswordRecoveryCreateOtpsTable1796600000002();
  await migration.up({ isTransactionActive: true, query: async (sql: string) => { executedSql.push(sql); return []; } } as never);
  await migration.down({ isTransactionActive: true, query: async (sql: string) => { executedSql.push(sql); return []; } } as never);
  assert.match(executedSql.slice(0, 3).join('\n'), /CREATE TABLE IF NOT EXISTS public\."password_reset_otps"/);
  assert.match(executedSql.slice(3).join('\n'), /Refusing to drop nonempty password_reset_otps/);

  assert.equal(AUTH_DOMAIN_EVENT_TYPES.includes('AUTH.PASSWORD_RECOVERY.OTP_ISSUED'), true);
  assert.deepEqual(EVENT_REGISTRY['AUTH.PASSWORD_RECOVERY.OTP_ISSUED'], [1]);

  const baseDir = 'src/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-locales';
  const enErr = JSON.parse(readFileSync(`${baseDir}/en/public-auth-password-recovery-errors.json`, 'utf8')) as { AUTH: Record<string, string> };
  const hiErr = JSON.parse(readFileSync(`${baseDir}/hi/public-auth-password-recovery-errors.json`, 'utf8')) as { AUTH: Record<string, string> };
  const enMsg = JSON.parse(readFileSync(`${baseDir}/en/public-auth-password-recovery-messages.json`, 'utf8')) as { AUTH: Record<string, string> };
  const hiMsg = JSON.parse(readFileSync(`${baseDir}/hi/public-auth-password-recovery-messages.json`, 'utf8')) as { AUTH: Record<string, string> };
  assert.ok(enErr.AUTH.PASSWORD_RECOVERY_TRANSACTION_FAILED && hiErr.AUTH.PASSWORD_RECOVERY_TRANSACTION_FAILED);
  assert.ok(enMsg.AUTH.PASSWORD_RECOVERY_ACCEPTED && hiMsg.AUTH.PASSWORD_RECOVERY_ACCEPTED);
  assert.equal(PUBLIC_AUTH_PASSWORD_RECOVERY_MOCK_SCENARIOS.FORBIDDEN.statusCode, HttpStatus.FORBIDDEN);

  const capture = (ex: unknown) => {
    let status = 0;
    let body: Record<string, unknown> = {};
    new PublicAuthHttpExceptionFilter().catch(ex, {
      switchToHttp: () => ({
        getRequest: () => ({ headers: { 'x-request-id': 'req-rec-1' } }),
        getResponse: () => ({ headersSent: false, setHeader: () => undefined, status: (code: number) => ({ json: (b: Record<string, unknown>) => { status = code; body = b; } }) }),
      }),
    } as unknown as ArgumentsHost);
    return { status, body };
  };

  const conflict = capture(new PublicAuthPasswordRecoveryIdempotencyConflictException());
  assert.equal(conflict.status, HttpStatus.CONFLICT);
  assert.equal(conflict.body.errorCode, 'AUTH.PASSWORD_RECOVERY.IDEMPOTENCY_CONFLICT');
  assert.equal(conflict.body.messageKey, 'errors.auth_password_recovery.idempotencyConflict');

  const val = capture(new PublicAuthPasswordRecoveryValidationException('bad', { identity: ['required'] }));
  assert.equal(val.status, HttpStatus.BAD_REQUEST);
  assert.deepEqual(val.body.validationErrors, [{ field: 'identity', message: 'required' }]);
});
