// RESPONSIBILITY: Unit tests for SuperadminIdempotencyInterceptor (Rule 103 replay, conflict rejection, POST/PUT/PATCH support).

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
  type CallHandler,
  type ExecutionContext,
} from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

function createCtx(method: string, url: string, headers: Record<string, string | undefined>, body: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        method,
        url,
        headers,
        body,
        user: { actorId: 'sa-1' },
      }),
    }),
  } as unknown as ExecutionContext;
}

test('SuperadminIdempotencyInterceptor replays identical payload and rejects conflicting payload with 409', async () => {
  const interceptor = new SuperadminIdempotencyInterceptor();
  let calls = 0;
  const handler: CallHandler = {
    handle: () => {
      calls += 1;
      return of({ ok: true, calls });
    },
  };

  const key = '11111111-1111-4111-8111-111111111111';
  const first = await lastValueFrom(
    interceptor.intercept(createCtx('PUT', '/api/v1/superadmin/settings/general', { 'idempotency-key': key }, { maintenance: true }), handler),
  );
  assert.deepEqual(first, { ok: true, calls: 1 });

  const replayed = await lastValueFrom(
    interceptor.intercept(createCtx('PUT', '/api/v1/superadmin/settings/general', { 'idempotency-key': key }, { maintenance: true }), handler),
  );
  assert.deepEqual(replayed, { ok: true, calls: 1 });

  assert.throws(
    () =>
      interceptor.intercept(
        createCtx('PUT', '/api/v1/superadmin/settings/general', { 'idempotency-key': key }, { maintenance: false }),
        handler,
      ),
    (err: unknown) => err instanceof ConflictException,
  );
});

test('SuperadminIdempotencyInterceptor requires idempotency key on POST/PUT/PATCH', () => {
  const interceptor = new SuperadminIdempotencyInterceptor();
  const handler: CallHandler = { handle: () => of({ ok: true }) };
  assert.throws(
    () => interceptor.intercept(createCtx('POST', '/api/v1/superadmin/test', {}, {}), handler),
    (err: unknown) => err instanceof BadRequestException,
  );
});

test('SuperadminIdempotencyInterceptor persists and replays idempotency keys in PostgreSQL when DataSource is initialized', async () => {
  const actorUuid = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const keyUuid = '22222222-2222-4222-8222-222222222222';
  const dbRows = new Map<string, { id: string; request_fingerprint: string; status: string; response_payload: unknown }>();
  let calls = 0;
  const handler: CallHandler = {
    handle: () => {
      calls += 1;
      return of({ persisted: true, calls });
    },
  };

  const mockDs = {
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('FROM public.users')) return [{ id: actorUuid }];
      return [];
    },
    async transaction(_isolation: string, work: (m: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<unknown>) {
      return work({
        async query(sql: string, params?: unknown[]) {
          if (sql.includes('INSERT INTO public.idempotency_keys')) {
            const k = String(params?.[4]);
            if (!dbRows.has(k)) {
              dbRows.set(k, {
                id: String(params?.[0]),
                request_fingerprint: String(params?.[5]),
                status: 'PENDING',
                response_payload: null,
              });
            }
            return [];
          }
          if (sql.includes('SELECT id, request_fingerprint, status, response_payload')) {
            const row = dbRows.get(String(params?.[3]));
            return row ? [row] : [];
          }
          if (sql.includes('UPDATE public.idempotency_keys')) {
            const row = [...dbRows.values()].find((r) => r.id === String(params?.[0]));
            if (row) {
              row.status = 'COMPLETED';
              row.response_payload = JSON.parse(String(params?.[1]));
            }
            return [];
          }
          return [];
        },
      });
    },
  };

  const interceptor = new SuperadminIdempotencyInterceptor(mockDs as never);
  const ctx = {
    switchToHttp: () => ({
      getRequest: () => ({
        method: 'POST',
        url: '/api/v1/superadmin/analytics/billing-reports/export',
        headers: { 'idempotency-key': keyUuid },
        body: { format: 'csv' },
        user: { actorId: actorUuid },
      }),
    }),
  } as unknown as ExecutionContext;

  const first = await lastValueFrom(interceptor.intercept(ctx, handler));
  assert.deepEqual(first, { persisted: true, calls: 1 });

  const replayed = await lastValueFrom(interceptor.intercept(ctx, handler));
  assert.deepEqual(replayed, { persisted: true, calls: 1 });

  const conflictCtx = {
    switchToHttp: () => ({
      getRequest: () => ({
        method: 'POST',
        url: '/api/v1/superadmin/analytics/billing-reports/export',
        headers: { 'idempotency-key': keyUuid },
        body: { format: 'json' },
        user: { actorId: actorUuid },
      }),
    }),
  } as unknown as ExecutionContext;

  await assert.rejects(
    () => lastValueFrom(interceptor.intercept(conflictCtx, handler)),
    (err: unknown) => err instanceof ConflictException,
  );
});

test('SuperadminIdempotencyInterceptor fails closed when actor is absent in PostgreSQL or DataSource missing in production', async () => {
  const actorUuid = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const keyUuid = '33333333-3333-4333-8333-333333333333';
  let calls = 0;
  const handler: CallHandler = {
    handle: () => {
      calls += 1;
      return of({ ok: true });
    },
  };

  const emptyUserDs = {
    isInitialized: true,
    async query() {
      return [];
    },
    async transaction() {
      throw new Error('transaction should not run for missing actor');
    },
  };

  const dbInterceptor = new SuperadminIdempotencyInterceptor(emptyUserDs as never);
  const ctx = {
    switchToHttp: () => ({
      getRequest: () => ({
        method: 'POST',
        url: '/api/v1/superadmin/test',
        headers: { 'idempotency-key': keyUuid },
        body: { a: 1 },
        user: { actorId: actorUuid },
      }),
    }),
  } as unknown as ExecutionContext;

  await assert.rejects(
    () => lastValueFrom(dbInterceptor.intercept(ctx, handler)),
    (err: unknown) => err instanceof ForbiddenException,
  );
  assert.equal(calls, 0);

  const prevEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    const noDbInterceptor = new SuperadminIdempotencyInterceptor();
    assert.throws(
      () => noDbInterceptor.intercept(ctx, handler),
      (err: unknown) => err instanceof ServiceUnavailableException,
    );
  } finally {
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
  }
});
