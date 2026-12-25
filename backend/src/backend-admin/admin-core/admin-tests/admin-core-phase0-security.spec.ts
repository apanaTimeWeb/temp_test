// RESPONSIBILITY: Unit regression tests verifying Phase 0 security fixes (idempotency secret redaction and suspended-library guard scoping).
// FLOW: node --test -> AdminCoreIdempotencyInterceptor / AdminCoreJwtAuthGuard

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { lastValueFrom, of } from 'rxjs';
import { createHmac } from 'node:crypto';

import { AdminCoreIdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { AdminCoreJwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';

import type { ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { DataSource } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const ACTOR_ID = '22222222-2222-4222-8222-222222222222';
const IDEM_KEY = '33333333-3333-4333-8333-333333333333';
const TEST_SECRET = 'phase0-test-secret-key';

function signJwt(payload: Record<string, unknown>): string {
  const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const s = createHmac('sha256', TEST_SECRET).update(`${h}.${p}`).digest('base64url');
  return `${h}.${p}.${s}`;
}

describe('Phase 0 Security Regression Suite', () => {
  it('redacts temporaryPassword and sensitive keys before persisting to public.idempotency_keys', async () => {
    let savedPayload = '';
    const ds = {
      isInitialized: true,
      query: async (sql: string, params: unknown[]) => {
        if (sql.includes('INSERT INTO public.idempotency_keys')) return [{ id: 'idem-1' }];
        if (sql.includes('UPDATE public.idempotency_keys')) {
          savedPayload = String(params[5] ?? '');
          return [];
        }
        return [];
      },
    } as unknown as DataSource;
    const interceptor = new AdminCoreIdempotencyInterceptor(ds);
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'POST',
          url: '/api/v1/admin/staff_users/abc/reset-password',
          body: { mode: 'auto' },
          headers: { 'idempotency-key': IDEM_KEY },
          tenantContext: { libraryId: LIB_ID, actorId: ACTOR_ID },
        }),
        getResponse: () => ({ statusCode: 200, setHeader: () => undefined, status: () => undefined }),
      }),
    } as unknown as ExecutionContext;
    const handler = {
      handle: () => of({ success: true, data: { temporaryPassword: 'SuperSecretValue!99', accessToken: 'tok-123', staffId: 'abc' } }),
    };

    const result = (await lastValueFrom(interceptor.intercept(ctx, handler))) as { data: { temporaryPassword: string } };
    assert.equal(result.data.temporaryPassword, 'SuperSecretValue!99');
    assert.equal(savedPayload.includes('SuperSecretValue!99'), false);
    assert.equal(savedPayload.includes('tok-123'), false);
    const parsed = JSON.parse(savedPayload) as { data: { temporaryPassword: string; accessToken: string; staffId: string } };
    assert.equal(parsed.data.temporaryPassword, '[REDACTED]');
    assert.equal(parsed.data.accessToken, '[REDACTED]');
    assert.equal(parsed.data.staffId, 'abc');
  });

  it('allows SUSPENDED library on billing-recovery routes while blocking operational routes', async () => {
    const seenFlags: boolean[] = [];
    const ds = {
      isInitialized: true,
      query: async (sql: string, params: unknown[]) => {
        if (sql.includes('FROM public.users')) return [{ id: ACTOR_ID }];
        if (sql.includes('FROM public.libraries')) {
          const allow = Boolean(params[1]);
          seenFlags.push(allow);
          return allow ? [{ id: LIB_ID }] : [];
        }
        return [];
      },
    } as unknown as DataSource;
    const cfg = { get: () => TEST_SECRET } as unknown as ConfigService;
    const guard = new AdminCoreJwtAuthGuard(cfg, ds);
    const token = signJwt({ sub: ACTOR_ID, libraryId: LIB_ID, role: 'ADMIN', exp: Math.floor(Date.now() / 1000) + 3600 });

    const makeCtx = (url: string) =>
      ({
        getHandler: () => (() => undefined),
        getClass: () => class Dummy {},
        switchToHttp: () => ({
          getRequest: () => ({ url, headers: { authorization: `Bearer ${token}` } }),
        }),
      }) as unknown as ExecutionContext;

    assert.equal(await guard.canActivate(makeCtx('/api/v1/admin/settings/profile')), true);
    assert.equal(await guard.canActivate(makeCtx('/api/v1/admin/navigation/entitlements')), true);
    await assert.rejects(() => guard.canActivate(makeCtx('/api/v1/admin/dashboard/overview')));
    assert.deepEqual(seenFlags, [true, true, false]);
  });
});
