import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';

import {
  PublicAuthPasswordResetDatabaseUnavailableException,
  PublicAuthPasswordResetIdempotencyConflictException,
  PublicAuthPasswordResetOtpInvalidException,
  PublicAuthPasswordResetValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-exceptions/public-auth-password-reset.exceptions.js';
import { PublicAuthPasswordResetService } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-services/public-auth-password-reset.service.js';

import type { DataSource } from 'typeorm';

test('auth-password-reset consumes identity-bound OTP, updates user password, revokes sessions, and emits outbox events', async () => {
  const expectedDigest = createHash('sha256').update('482910').digest('hex');
  let consumed = false;
  let passwordUpdated = false;
  let sessionsRevoked = false;
  const outbox: Array<{ eventType: string }> = [];
  const idempotency = new Map<string, { requestFingerprint: string; responseStatus: number; responsePayload: unknown }>();

  const query = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('FROM public.idempotency_keys')) {
      const hit = idempotency.get(String(params[0]));
      return hit
        ? [{ idempotency_key: String(params[0]), request_fingerprint: hit.requestFingerprint, response_status: hit.responseStatus, response_payload: hit.responsePayload }]
        : [];
    }
    if (sql.includes('INSERT INTO public.idempotency_keys')) {
      idempotency.set(String(params[2]), {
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
    if (sql.includes('FROM public.users')) {
      return [{ id: '11111111-1111-1111-1111-111111111111' }];
    }
    if (sql.includes('FROM public.password_reset_otps')) {
      if (!consumed && params[0] === expectedDigest) {
        return [{ id: '33333333-3333-3333-3333-333333333333', user_id: '11111111-1111-1111-1111-111111111111', attempt_count: 0, max_attempts: 5 }];
      }
      return [];
    }
    if (sql.includes('UPDATE public.password_reset_otps') && sql.includes('consumed_at')) {
      consumed = true;
      return [{ id: '33333333-3333-3333-3333-333333333333' }];
    }
    if (sql.includes('UPDATE public.users')) {
      passwordUpdated = true;
      return [{ id: '11111111-1111-1111-1111-111111111111' }];
    }
    if (sql.includes('UPDATE public.user_sessions')) {
      sessionsRevoked = true;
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

  const service = new PublicAuthPasswordResetService(dataSource);
  const key1 = '11111111-1111-4111-8111-111111111111';
  const ok = await service.resetPassword({ identity: 'owner@takshila.org', otp: '482910', newPassword: 'NewPassword1' }, key1);
  assert.equal(ok.success, true);
  assert.ok(ok.requestId.length > 0);
  assert.equal(ok.data.sessionsRevoked, true);
  assert.equal(passwordUpdated, true);
  assert.equal(sessionsRevoked, true);
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.PASSWORD_RESET.COMPLETED'), true);
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.PASSWORD_RESET.SESSIONS_REVOKED'), true);

  await assert.rejects(
    () => service.resetPassword({ identity: 'owner@takshila.org', otp: '482910', newPassword: 'NewPassword2' }),
    (err: unknown) => err instanceof PublicAuthPasswordResetOtpInvalidException,
  );
  await assert.rejects(
    () => service.resetPassword({ otp: '12345', newPassword: 'weak' }),
    (err: unknown) => err instanceof PublicAuthPasswordResetValidationException,
  );

  const unconfigured = new PublicAuthPasswordResetService();
  await assert.rejects(
    () => unconfigured.resetPassword({ otp: '482910', newPassword: 'NewPassword1' }),
    (err: unknown) => err instanceof PublicAuthPasswordResetDatabaseUnavailableException,
  );
});

test('auth-password-reset maps concurrent 23505 idempotency violation to 409', async () => {
  const expectedDigest = createHash('sha256').update('482910').digest('hex');
  const raceDs = {
    isInitialized: true,
    manager: { query: async () => [] },
    async transaction<T>(fn: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>): Promise<T> {
      return fn({
        query: async (sql: string, params: unknown[] = []) => {
          if (sql.includes('FROM public.users')) return [{ id: '11111111-1111-1111-1111-111111111111' }];
          if (sql.includes('FROM public.password_reset_otps') && params[0] === expectedDigest) {
            return [{ id: '33333333-3333-3333-3333-333333333333', user_id: '11111111-1111-1111-1111-111111111111', attempt_count: 0, max_attempts: 5 }];
          }
          if (sql.includes('UPDATE public.password_reset_otps')) return [{ id: '33333333-3333-3333-3333-333333333333' }];
          if (sql.includes('UPDATE public.users')) return [{ id: '11111111-1111-1111-1111-111111111111' }];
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

  const svc = new PublicAuthPasswordResetService(raceDs);
  await assert.rejects(
    () => svc.resetPassword({ identity: 'owner@takshila.org', otp: '482910', newPassword: 'NewPassword1' }, '44444444-4444-4444-8444-444444444444'),
    (err: unknown) => err instanceof PublicAuthPasswordResetIdempotencyConflictException,
  );
});
