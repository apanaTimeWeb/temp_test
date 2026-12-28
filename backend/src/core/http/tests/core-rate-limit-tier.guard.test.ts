// RESPONSIBILITY: Unit tests for CoreRateLimitTierGuard covering 200 within limit, 429 over limit, safe pass-through without service, and metadata resolution.
// FLOW: tsx --test -> CoreRateLimitTierGuard -> CorePlatformRateLimitService mock

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpException, HttpStatus, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { CoreRateLimitTierGuard, RATE_LIMIT_TIER_METADATA_KEY } from '@/core/http/guards/core-rate-limit-tier.guard.js';
import type { CorePlatformRateLimitService } from '@/core/http/services/core-platform-rate-limit.service.js';

const ACTOR_ID = '11111111-1111-4111-8111-111111111111';

function createContext(tier: unknown, reqOverrides: Record<string, unknown> = {}): ExecutionContext {
  class DummyController {
    handler() {}
  }
  if (tier !== undefined) {
    Reflect.defineMetadata(RATE_LIMIT_TIER_METADATA_KEY, tier, DummyController.prototype.handler);
  }
  const req = {
    method: 'GET',
    route: { path: '/api/v1/admin/accounting/reports/financial' },
    socket: { remoteAddress: '203.0.113.10' },
    tenantContext: { actorId: ACTOR_ID },
    requestId: '22222222-2222-4222-8222-222222222222',
    ...reqOverrides,
  };
  return {
    getHandler: () => DummyController.prototype.handler,
    getClass: () => DummyController,
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe('CoreRateLimitTierGuard', () => {
  it('passes through safely when CorePlatformRateLimitService is absent (unit test DI)', async () => {
    const guard = new CoreRateLimitTierGuard(new Reflector(), undefined);
    const allowed = await guard.canActivate(createContext('ADMIN_FINANCE_REPORT_READ'));
    assert.equal(allowed, true);
  });

  it('passes through when route has no rateLimitTier metadata', async () => {
    let called = false;
    const svc = { consume: async () => { called = true; } } as unknown as CorePlatformRateLimitService;
    const guard = new CoreRateLimitTierGuard(new Reflector(), svc);
    assert.equal(await guard.canActivate(createContext(undefined)), true);
    assert.equal(called, false);
  });

  it('allows request (200 path) within limit and forwards mapped bucket, actor UUID, and IP+route key', async () => {
    const calls: Array<[string, string, string | null]> = [];
    const svc = {
      consume: async (tier: 'read' | 'write', actorId: string, ip: string | null) => {
        calls.push([tier, actorId, ip]);
      },
    } as unknown as CorePlatformRateLimitService;
    const guard = new CoreRateLimitTierGuard(new Reflector(), svc);
    assert.equal(await guard.canActivate(createContext('ADMIN_FINANCE_REPORT_READ')), true);
    assert.deepEqual(calls, [['read', ACTOR_ID, '203.0.113.10:GET:/api/v1/admin/accounting/reports/financial']]);
  });

  it('throws HttpException 429 Too Many Requests when rate limit is exceeded', async () => {
    let hits = 0;
    const svc = {
      consume: async () => {
        hits += 1;
        if (hits > 1) throw new Error('RATE_LIMIT.REQUEST.EXCEEDED');
      },
    } as unknown as CorePlatformRateLimitService;
    const guard = new CoreRateLimitTierGuard(new Reflector(), svc);
    const ctx = createContext('ADMIN_FINANCE_REPORT_READ');

    assert.equal(await guard.canActivate(ctx), true);
    await assert.rejects(
      () => guard.canActivate(ctx),
      (err: unknown) => {
        assert.ok(err instanceof HttpException);
        assert.equal(err.getStatus(), HttpStatus.TOO_MANY_REQUESTS);
        const body = err.getResponse() as { errorCode: string; statusCode: number; success: boolean };
        assert.equal(body.success, false);
        assert.equal(body.statusCode, HttpStatus.TOO_MANY_REQUESTS);
        assert.equal(body.errorCode, 'RATE_LIMIT.REQUEST.EXCEEDED');
        return true;
      },
    );
  });

  it('derives deterministic UUID for unauthenticated requests and maps backend failure to 503', async () => {
    let seenActor = '';
    const okSvc = {
      consume: async (_t: string, actor: string) => { seenActor = actor; },
    } as unknown as CorePlatformRateLimitService;
    const okGuard = new CoreRateLimitTierGuard(new Reflector(), okSvc);
    const anonCtx = createContext('PUBLIC_AUTH_STRICT', { tenantContext: undefined, user: undefined });
    assert.equal(await okGuard.canActivate(anonCtx), true);
    assert.match(seenActor, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);

    const downSvc = {
      consume: async () => { throw new Error('RATE_LIMIT.BACKEND.UNAVAILABLE'); },
    } as unknown as CorePlatformRateLimitService;
    const downGuard = new CoreRateLimitTierGuard(new Reflector(), downSvc);
    await assert.rejects(
      () => downGuard.canActivate(anonCtx),
      (err: unknown) => err instanceof HttpException && err.getStatus() === HttpStatus.SERVICE_UNAVAILABLE,
    );
  });

  it('ignores spoofed x-forwarded-for header when req.ip is loopback (SEC-12)', async () => {
    const keys: Array<string | null> = [];
    const svc = {
      consume: async (_t: string, _actor: string, ipKey: string | null) => { keys.push(ipKey); },
    } as unknown as CorePlatformRateLimitService;
    const guard = new CoreRateLimitTierGuard(new Reflector(), svc);
    const spoofCtx = createContext('PUBLIC_AUTH_STRICT', {
      ip: '127.0.0.1',
      headers: { 'x-forwarded-for': '203.0.113.99' },
      tenantContext: undefined,
      user: undefined,
    });
    assert.equal(await guard.canActivate(spoofCtx), true);
    assert.equal(keys[0]?.startsWith('127.0.0.1:'), true);
    assert.equal(keys[0]?.includes('203.0.113.99'), false);
  });
});
