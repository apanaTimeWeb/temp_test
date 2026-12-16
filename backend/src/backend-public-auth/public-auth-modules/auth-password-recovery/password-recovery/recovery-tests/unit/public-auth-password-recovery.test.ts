import assert from 'node:assert/strict';
import test from 'node:test';

import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';
import { PublicAuthPasswordRecoveryCommandController } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-controllers/public-auth-password-recovery-command.controller.js';
import { PublicAuthPasswordRecoveryIdempotencyConflictException } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-exceptions/public-auth-password-recovery.exceptions.js';
import { PublicAuthPasswordRecoveryService } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-services/public-auth-password-recovery.service.js';
import { PublicAuthPasswordRecoveryCreateOtpsTable1796600000002 } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-migrations/1796600000002-PublicAuthPasswordRecovery-CreateOtpsTable.js';

import type { ArgumentsHost } from '@nestjs/common';
import type { DataSource } from 'typeorm';

test('auth-password-recovery persists OTP + outbox handoff only for matched user and replays idempotently', async () => {
  const insertedOtps: unknown[] = [];
  const outbox: Array<{ eventType: string }> = [];
  const auditLogs: Array<{ action: string; entityType: string }> = [];
  const idempotency = new Map<string, { actorId: string; requestFingerprint: string; responseStatus: number; responsePayload: unknown }>();

  const query = async (sql: string, params: unknown[] = []) => {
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
      outbox.push({ eventType: String(params[2]) });
      return [];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ action: String(params[3]), entityType: String(params[4]) });
      return [];
    }
    if (sql.includes('FROM public.users')) {
      return params[0] === 'owner@takshila.org'
        ? [{ id: '11111111-1111-1111-1111-111111111111', channel: 'EMAIL' }]
        : [];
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

  const service = new PublicAuthPasswordRecoveryService(dataSource);
  const key1 = '11111111-1111-4111-8111-111111111111';
  const key2 = '22222222-2222-4222-8222-222222222222';
  const known = await service.requestRecovery({ identity: 'owner@takshila.org' }, key1);
  const replay = await service.requestRecovery({ identity: 'owner@takshila.org' }, key1);
  const unknown = await service.requestRecovery({ identity: 'nobody@unknown.org' }, key2);

  assert.equal(known.success, true);
  assert.equal(replay.success, true);
  assert.equal(unknown.success, true);
  assert.equal(known.message, unknown.message);
  assert.equal(insertedOtps.length, 1);
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.PASSWORD_RECOVERY.OTP_ISSUED'), true);
  assert.equal(auditLogs.some((e) => e.action === 'AUTH.PASSWORD_RECOVERY.OTP_ISSUED' && e.entityType === 'password_reset_otp'), true);
  assert.equal(idempotency.has(key2), false);

  await assert.rejects(
    () => service.requestRecovery({ identity: 'other@takshila.org' }, key1),
    (err: unknown) => err instanceof PublicAuthPasswordRecoveryIdempotencyConflictException,
  );

  const controller = new PublicAuthPasswordRecoveryCommandController(service);
  const viaXHeader = await controller.requestRecovery(undefined, key1, { identity: 'owner@takshila.org' });
  assert.equal(viaXHeader.success, true);

  let capturedStatus = 0;
  let capturedBody: Record<string, unknown> = {};
  const filter = new PublicAuthHttpExceptionFilter();
  filter.catch(new PublicAuthPasswordRecoveryIdempotencyConflictException(), {
    switchToHttp: () => ({
      getRequest: () => ({ headers: { 'x-request-id': 'req-rec-1' } }),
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
  assert.equal(capturedStatus, 409);
  assert.equal(capturedBody.errorCode, 'AUTH.PASSWORD_RECOVERY.IDEMPOTENCY_CONFLICT');
});

test('auth-password-recovery maps concurrent 23505 idempotency violation to 409', async () => {
  const raceDs = {
    isInitialized: true,
    manager: { query: async () => [] },
    async transaction<T>(fn: (manager: { query: (sql: string) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
      return fn({
        query: async (sql: string) => {
          if (sql.includes('FROM public.users')) {
            return [{ id: '11111111-1111-1111-1111-111111111111', channel: 'EMAIL' }];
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

  const svc = new PublicAuthPasswordRecoveryService(raceDs);
  await assert.rejects(
    () => svc.requestRecovery({ identity: 'owner@takshila.org' }, '33333333-3333-4333-8333-333333333333'),
    (err: unknown) => err instanceof PublicAuthPasswordRecoveryIdempotencyConflictException,
  );
});

test('auth-password-recovery migration creates password_reset_otps with required columns and guarded rollback', async () => {
  const executedSql: string[] = [];
  const qr = {
    isTransactionActive: true,
    query: async (sql: string) => {
      executedSql.push(sql);
      return [];
    },
  };
  const migration = new PublicAuthPasswordRecoveryCreateOtpsTable1796600000002();
  await migration.up(qr as never);
  await migration.down(qr as never);
  const joinedUp = executedSql.slice(0, 3).join('\n');
  assert.match(joinedUp, /CREATE TABLE IF NOT EXISTS public\."password_reset_otps"/);
  assert.match(joinedUp, /"identity_channel" text NOT NULL/);
  assert.match(joinedUp, /"otp_digest" text NOT NULL/);
  assert.match(executedSql.slice(3).join('\n'), /Refusing to drop nonempty password_reset_otps/);
});
