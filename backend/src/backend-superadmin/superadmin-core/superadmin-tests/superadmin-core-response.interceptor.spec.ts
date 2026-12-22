// RESPONSIBILITY: Behavioral unit tests for SuperadminResponseInterceptor (envelope wrapping, pass-through, ?format=rag bypass).

import assert from 'node:assert/strict';
import test from 'node:test';

import { type CallHandler, type ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';

import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

function createCtx(query?: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ query }) }),
  } as unknown as ExecutionContext;
}

test('SuperadminResponseInterceptor wraps plain payloads with success/data/timestamp', async () => {
  const interceptor = new SuperadminResponseInterceptor();
  const res = (await lastValueFrom(interceptor.intercept(createCtx(), { handle: () => of({ id: '1' }) } as CallHandler))) as {
    success: boolean;
    data: { id: string };
    timestamp: string;
  };
  assert.equal(res.success, true);
  assert.deepEqual(res.data, { id: '1' });
  assert.equal(Number.isFinite(Date.parse(res.timestamp)), true);
});

test('SuperadminResponseInterceptor passes through already-enveloped payloads, null/undefined, and ?format=rag markdown', async () => {
  const interceptor = new SuperadminResponseInterceptor();
  const enveloped = { success: true, data: [1, 2], statusCode: 200 };
  assert.deepEqual(await lastValueFrom(interceptor.intercept(createCtx(), { handle: () => of(enveloped) } as CallHandler)), enveloped);
  assert.equal(await lastValueFrom(interceptor.intercept(createCtx(), { handle: () => of(null) } as CallHandler)), null);
  assert.equal(await lastValueFrom(interceptor.intercept(createCtx(), { handle: () => of(undefined) } as CallHandler)), undefined);
  assert.equal(
    await lastValueFrom(interceptor.intercept(createCtx({ format: 'rag' }), { handle: () => of('# RAG Report') } as CallHandler)),
    '# RAG Report',
  );
});
