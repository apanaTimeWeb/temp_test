// RESPONSIBILITY: Unit tests for SuperadminIdempotencyInterceptor (Rule 103 reserve/replay/PENDING/error-release/conflict/headers).

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  ServiceUnavailableException,
  type CallHandler,
  type ExecutionContext,
} from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

function createCtx(
  method: string,
  url: string,
  headers: Record<string, string | undefined>,
  body: unknown,
  actorId = 'sa-1',
  resStatus = HttpStatus.OK,
): { ctx: ExecutionContext; resHeaders: Record<string, string>; getStatus: () => number } {
  const resHeaders: Record<string, string> = {};
  let currentStatus = resStatus;
  const ctx = {
    switchToHttp: () => ({
      getRequest: () => ({ method, url, headers, body, user: { actorId } }),
      getResponse: () => ({
        get statusCode() {
          return currentStatus;
        },
        status(code: number) {
          currentStatus = code;
        },
        setHeader(name: string, value: string) {
          resHeaders[name] = value;
        },
      }),
    }),
  } as unknown as ExecutionContext;
  return { ctx, resHeaders, getStatus: () => currentStatus };
}

test('SuperadminIdempotencyInterceptor replays identical payload with X-Cache header and rejects conflicting payload with 409', async () => {
  const interceptor = new SuperadminIdempotencyInterceptor();
  let calls = 0;
  const handler: CallHandler = { handle: () => of({ ok: true, calls: ++calls }) };

  const key = '11111111-1111-4111-8111-111111111111';
  const c1 = createCtx('PUT', '/api/v1/superadmin/settings/general?a=1', { 'idempotency-key': key }, { maintenance: true }, 'sa-1', HttpStatus.CREATED);
  const first = await lastValueFrom(interceptor.intercept(c1.ctx, handler));
  assert.deepEqual(first, { ok: true, calls: 1 });

  const c2 = createCtx('PUT', '/api/v1/superadmin/settings/general?a=2', { 'idempotency-key': key }, { maintenance: true });
  const replayed = await lastValueFrom(interceptor.intercept(c2.ctx, handler));
  assert.deepEqual(replayed, { ok: true, calls: 1 });
  assert.equal(c2.resHeaders['X-Cache'], 'IDEMPOTENCY_HIT');
  assert.equal(c2.getStatus(), HttpStatus.CREATED);

  assert.throws(
    () => interceptor.intercept(createCtx('PUT', '/api/v1/superadmin/settings/general', { 'idempotency-key': key }, { maintenance: false }).ctx, handler),
    (err: unknown) => err instanceof ConflictException,
  );
});

test('SuperadminIdempotencyInterceptor requires idempotency key and rejects conflicting dual headers', () => {
  const interceptor = new SuperadminIdempotencyInterceptor();
  const handler: CallHandler = { handle: () => of({ ok: true }) };
  assert.throws(
    () => interceptor.intercept(createCtx('POST', '/api/v1/superadmin/test', {}, {}).ctx, handler),
    (err: unknown) => err instanceof BadRequestException,
  );
  assert.throws(
    () =>
      interceptor.intercept(
        createCtx('POST', '/api/v1/superadmin/test', { 'idempotency-key': 'aaaaaaaa-aaaa', 'x-idempotency-key': 'bbbbbbbb-bbbb' }, {}).ctx,
        handler,
      ),
    (err: unknown) => err instanceof BadRequestException,
  );
});

test('SuperadminIdempotencyInterceptor executes durable PG reserve -> complete -> replay, in-flight 409, and error rollback release', async () => {
  const actorUuid = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const keyUuid = '22222222-2222-4222-8222-222222222222';
  const dbRows = new Map<string, { id: string; request_fingerprint: string; status: string; response_status: number | null; response_payload: unknown }>();
  let calls = 0;

  const mockDs = {
    isInitialized: true,
    async query(sql: string, params?: unknown[]) {
      if (sql.includes('FROM public.users')) return [{ id: actorUuid }];
      if (sql.includes('INSERT INTO public.idempotency_keys')) {
        const k = String(params?.[4]);
        if (dbRows.has(k)) return [];
        const id = String(params?.[0]);
        dbRows.set(k, { id, request_fingerprint: String(params?.[5]), status: 'PENDING', response_status: null, response_payload: null });
        return [{ id }];
      }
      if (sql.includes('SELECT id::text AS id, request_fingerprint')) {
        const row = dbRows.get(String(params?.[3]));
        return row ? [row] : [];
      }
      if (sql.includes('UPDATE public.idempotency_keys')) {
        const row = [...dbRows.values()].find((r) => r.id === String(params?.[0]));
        if (row) {
          row.status = 'COMPLETED';
          row.response_status = Number(params?.[1]);
          row.response_payload = JSON.parse(String(params?.[2]));
        }
        return [];
      }
      if (sql.includes('DELETE FROM public.idempotency_keys')) {
        for (const [k, r] of dbRows.entries()) {
          if (r.id === String(params?.[0]) && r.status === 'PENDING') dbRows.delete(k);
        }
        return [];
      }
      return [];
    },
  };

  const interceptor = new SuperadminIdempotencyInterceptor(mockDs as never);
  const okHandler: CallHandler = { handle: () => of({ persisted: true, calls: ++calls }) };

  const c1 = createCtx('POST', '/api/v1/superadmin/analytics/billing-reports/export', { 'idempotency-key': keyUuid }, { format: 'csv' }, actorUuid, HttpStatus.CREATED);
  const first = await lastValueFrom(interceptor.intercept(c1.ctx, okHandler));
  assert.deepEqual(first, { persisted: true, calls: 1 });

  const c2 = createCtx('POST', '/api/v1/superadmin/analytics/billing-reports/export', { 'idempotency-key': keyUuid }, { format: 'csv' }, actorUuid);
  const replayed = await lastValueFrom(interceptor.intercept(c2.ctx, okHandler));
  assert.deepEqual(replayed, { persisted: true, calls: 1 });
  assert.equal(c2.resHeaders['X-Cache'], 'IDEMPOTENCY_HIT');
  assert.equal(c2.getStatus(), HttpStatus.CREATED);

  await assert.rejects(
    () =>
      lastValueFrom(
        interceptor.intercept(
          createCtx('POST', '/api/v1/superadmin/analytics/billing-reports/export', { 'idempotency-key': keyUuid }, { format: 'json' }, actorUuid).ctx,
          okHandler,
        ),
      ),
    (err: unknown) => err instanceof ConflictException,
  );

  // Failed request deletes PENDING row so retry succeeds; concurrent PENDING returns 409.
  const retryKey = '44444444-4444-4444-8444-444444444444';
  const failHandler: CallHandler = { handle: () => throwError(() => new Error('boom')) };
  await assert.rejects(
    () => lastValueFrom(interceptor.intercept(createCtx('POST', '/api/v1/superadmin/retry', { 'idempotency-key': retryKey }, { x: 1 }, actorUuid).ctx, failHandler)),
    /boom/,
  );
  assert.equal(dbRows.has(retryKey), false);

  dbRows.set('55555555-5555-4555-8555-555555555555', {
    id: 'pending-id',
    request_fingerprint: (await import('node:crypto')).createHash('sha256').update(JSON.stringify({ x: 1 })).digest('hex'),
    status: 'PENDING',
    response_status: null,
    response_payload: null,
  });
  await assert.rejects(
    () => lastValueFrom(interceptor.intercept(createCtx('POST', '/api/v1/superadmin/busy', { 'idempotency-key': '55555555-5555-4555-8555-555555555555' }, { x: 1 }, actorUuid).ctx, okHandler)),
    (err: unknown) => err instanceof ConflictException && err.message === 'IDEMPOTENCY.IN_PROGRESS',
  );
});

test('SuperadminIdempotencyInterceptor fails closed when actor is absent in PostgreSQL or DataSource missing in production', async () => {
  const actorUuid = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const keyUuid = '33333333-3333-4333-8333-333333333333';
  let calls = 0;
  const handler: CallHandler = { handle: () => of({ ok: true, calls: ++calls }) };
  const emptyUserDs = { isInitialized: true, async query() { return []; } };

  const dbInterceptor = new SuperadminIdempotencyInterceptor(emptyUserDs as never);
  await assert.rejects(
    () => lastValueFrom(dbInterceptor.intercept(createCtx('POST', '/api/v1/superadmin/test', { 'idempotency-key': keyUuid }, { a: 1 }, actorUuid).ctx, handler)),
    (err: unknown) => err instanceof ForbiddenException,
  );
  assert.equal(calls, 0);

  const prevEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    const noDbInterceptor = new SuperadminIdempotencyInterceptor();
    assert.throws(
      () => noDbInterceptor.intercept(createCtx('POST', '/api/v1/superadmin/test', { 'idempotency-key': keyUuid }, { a: 1 }, actorUuid).ctx, handler),
      (err: unknown) => err instanceof ServiceUnavailableException,
    );
  } finally {
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
  }
});
