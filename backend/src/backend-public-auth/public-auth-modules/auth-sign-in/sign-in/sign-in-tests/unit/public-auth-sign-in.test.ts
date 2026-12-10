import assert from 'node:assert/strict';
import test from 'node:test';

import {
  PublicAuthSignInAccountLockedException,
  PublicAuthSignInDatabaseUnavailableException,
  PublicAuthSignInIdempotencyConflictException,
  PublicAuthSignInInvalidCredentialsException,
  PublicAuthSignInRoleNotAssignedException,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';
import { PublicAuthSignInService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in.service.js';

import type { DataSource } from 'typeorm';

function createSignInDataSource(initialFailedCount = 0) {
  const attempts: Array<{ userId: string | null; status: string; reason: string | null }> = [];
  const sessions: Array<{ id: string; userId: string }> = [];
  const outbox: Array<{ eventType: string }> = [];
  const idempotency = new Map<string, { requestFingerprint: string; responseStatus: number; responsePayload: unknown }>();
  let failedCount = initialFailedCount;
  const passwordHash = PublicAuthSignInService.hashPassword('Secret123');

  const query = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('FROM public.idempotency_keys')) {
      const hit = idempotency.get(String(params[0]));
      return hit
        ? [{ idempotency_key: String(params[0]), request_fingerprint: hit.requestFingerprint, status: 'COMPLETED', response_status: hit.responseStatus, response_payload: hit.responsePayload }]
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
      sessions.push({ id: String(params[0]), userId: String(params[1]) });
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

  return { dataSource, attempts, sessions, outbox };
}

test('auth-sign-in verifies password via repositories/mapper, enforces lockout & role assignment, issues JWT, and persists failed attempts', async () => {
  const { dataSource, attempts, sessions, outbox } = createSignInDataSource();
  const service = new PublicAuthSignInService(dataSource);
  const idemKey = '11111111-1111-4111-8111-111111111111';

  const ok = await service.login({ email: 'owner@takshila.org', password: 'Secret123', role: 'superadmin' }, idemKey);
  assert.equal(ok.success, true);
  assert.equal(ok.data.role, 'superadmin');
  assert.ok(ok.data.accessToken.split('.').length === 3);
  assert.ok(ok.requestId.length > 0);
  assert.equal(sessions.length, 1);
  assert.equal(outbox.some((e) => e.eventType === 'AUTH.SIGN_IN.SESSION_CREATED'), true);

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
