// RESPONSIBILITY: Unit tests for SuperadminIdempotencyInterceptor (Rule 103 replay, conflict rejection, POST/PUT/PATCH support).

import assert from 'node:assert/strict';
import test from 'node:test';

import { BadRequestException, ConflictException, type CallHandler, type ExecutionContext } from '@nestjs/common';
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
