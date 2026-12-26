// RESPONSIBILITY: Behavioral unit tests for hardened manager-core guards, idempotency, navigation, i18n, and domain events.
// FLOW: tsx --test -> manager-core.spec.ts

import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { firstValueFrom, of, throwError } from 'rxjs';

import { resolveVerifiedBranchId } from '@/backend-manager/manager-core/manager-decorators/manager-branch-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerDomainEventService } from '@/backend-manager/manager-core/manager-services/manager-domain-event.service.js';
import { ManagerI18nService } from '@/backend-manager/manager-core/manager-services/manager-i18n.service.js';

const SECRET = 'test-hs256-secret-value-for-manager-core-spec';
const LIB_A = '11111111-1111-4111-8111-111111111111';
const LIB_B = '22222222-2222-4222-8222-222222222222';
const BR_A = '33333333-3333-4333-8333-333333333333';
const BR_B = '44444444-4444-4444-8444-444444444444';
const ACTOR = '55555555-5555-4555-8555-555555555555';
const IDEM_KEY = '77777777-7777-4777-8777-777777777777';

function signJwt(header: Record<string, unknown>, payload: Record<string, unknown>, secret = SECRET): string {
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const s = createHmac('sha256', secret).update(`${h}.${p}`).digest('base64url');
  return `${h}.${p}.${s}`;
}

function makeHttpCtx(req: Record<string, unknown>, res: Record<string, unknown> = {}, handlerRoles?: string[]): ExecutionContext {
  const handler = () => undefined;
  if (handlerRoles) Reflect.defineMetadata('roles', handlerRoles, handler);
  return {
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
    getHandler: () => handler,
    getClass: () => class DummyController {},
  } as unknown as ExecutionContext;
}

describe('manager-core security and reliability suite', () => {
  it('JwtAuthGuard enforces HS256 alg, iss, aud, nbf, exp, tokenType, tenant and branch scope', async () => {
    const configMap: Record<string, string> = { JWT_SECRET: SECRET, JWT_ISSUER: 'smartlib', JWT_AUDIENCE: 'manager-api' };
    const guard = new JwtAuthGuard({ get: (k: string) => configMap[k] } as never);
    const futureExp = Math.floor(Date.now() / 1000) + 600;
    const basePayload = { sub: ACTOR, libraryId: LIB_A, branchId: BR_A, role: 'MANAGER', exp: futureExp, iss: 'smartlib', aud: 'manager-api' };

    // Valid token
    const okReq: Record<string, unknown> = { headers: { authorization: `Bearer ${signJwt({ alg: 'HS256', typ: 'JWT' }, basePayload)}` }, query: {}, body: {} };
    assert.equal(await guard.canActivate(makeHttpCtx(okReq)), true);
    assert.deepEqual(okReq.tenantContext, { libraryId: LIB_A, actorId: ACTOR, branchId: BR_A, roles: ['MANAGER'] });

    // Reject alg: none and alg: RS256
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'none', typ: 'JWT' }, basePayload)}` } })), UnauthorizedException);
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'RS256', typ: 'JWT' }, basePayload)}` } })), UnauthorizedException);

    // Reject wrong iss/aud, future nbf, refresh tokenType, and non-finite exp
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'HS256' }, { ...basePayload, iss: 'evil' })}` } })), UnauthorizedException);
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'HS256' }, { ...basePayload, aud: 'other' })}` } })), UnauthorizedException);
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'HS256' }, { ...basePayload, nbf: futureExp })}` } })), UnauthorizedException);
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'HS256' }, { ...basePayload, tokenType: 'refresh' })}` } })), UnauthorizedException);
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'HS256' }, { ...basePayload, exp: '9999999999' })}` } })), UnauthorizedException);

    // Reject cross-tenant header & cross-branch query/body/params with 403
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'HS256' }, basePayload)}`, 'x-library-id': LIB_B } })), ForbiddenException);
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'HS256' }, basePayload)}` }, query: { branchId: BR_B } })), ForbiddenException);
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'HS256' }, basePayload)}` }, params: { branchId: BR_B } })), ForbiddenException);

    // Reject malformed non-UUID branchId claim with 401 (never collapse to all-branch access)
    await assert.rejects(() => guard.canActivate(makeHttpCtx({ headers: { authorization: `Bearer ${signJwt({ alg: 'HS256' }, { ...basePayload, branchId: 'not-a-uuid' })}` } })), UnauthorizedException);
  });

  it('RolesGuard and resolveVerifiedBranchId enforce RBAC and branch scope', () => {
    const rolesGuard = new RolesGuard();
    assert.equal(rolesGuard.canActivate(makeHttpCtx({ tenantContext: { roles: ['manager'] } }, {}, ['MANAGER'])), true);
    assert.throws(() => rolesGuard.canActivate(makeHttpCtx({ tenantContext: { roles: ['STAFF'] } }, {}, ['MANAGER'])), ForbiddenException);
    assert.equal(resolveVerifiedBranchId({ tenantContext: { branchId: BR_A } }, BR_A), BR_A);
    assert.throws(() => resolveVerifiedBranchId({ tenantContext: { branchId: BR_A } }, BR_B), ForbiddenException);
  });

  it('IdempotencyInterceptor enforces UUIDv4, DELETE, canonical payload hash, X-Cache replay, 409 mismatch, and zero runtime DDL', async () => {
    const interceptor = new IdempotencyInterceptor(undefined);
    const headers: Record<string, string> = {};
    const res = { setHeader: (k: string, v: string) => { headers[k] = v; } };

    // GET never requires key
    const getOut = await firstValueFrom(interceptor.intercept(makeHttpCtx({ method: 'GET', url: '/x' }, res), { handle: () => of({ ok: true }) }));
    assert.deepEqual(getOut, { ok: true });

    // Non-UUIDv4 rejected on POST and DELETE
    assert.throws(() => interceptor.intercept(makeHttpCtx({ method: 'POST', url: '/x', headers: { 'idempotency-key': 'not-a-uuid-v4' } }, res), { handle: () => of({}) }), BadRequestException);
    assert.throws(() => interceptor.intercept(makeHttpCtx({ method: 'DELETE', url: '/x', headers: {} }, res), { handle: () => of({}) }), BadRequestException);

    // First POST stores response; key-order-shuffled replay sets X-Cache: IDEMPOTENCY_HIT
    const first = await firstValueFrom(
      interceptor.intercept(makeHttpCtx({ method: 'POST', url: '/x', headers: { 'idempotency-key': IDEM_KEY }, body: { b: 2, a: 1 }, tenantContext: { libraryId: LIB_A, actorId: ACTOR } }, res), { handle: () => of({ created: true }) }),
    );
    assert.deepEqual(first, { created: true });
    const replay = await firstValueFrom(
      interceptor.intercept(makeHttpCtx({ method: 'POST', url: '/x', headers: { 'idempotency-key': IDEM_KEY }, body: { a: 1, b: 2 }, tenantContext: { libraryId: LIB_A, actorId: ACTOR } }, res), { handle: () => of({ created: false }) }),
    );
    assert.deepEqual(replay, { created: true });
    assert.equal(headers['X-Cache'], 'IDEMPOTENCY_HIT');

    // Changed payload OR changed query string with same key throws 409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH
    assert.throws(
      () => interceptor.intercept(makeHttpCtx({ method: 'POST', url: '/x', headers: { 'idempotency-key': IDEM_KEY }, body: { a: 999 }, tenantContext: { libraryId: LIB_A, actorId: ACTOR } }, res), { handle: () => of({}) }),
      (err: unknown) => err instanceof ConflictException && JSON.stringify((err as ConflictException).getResponse()).includes('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH'),
    );
    await firstValueFrom(
      interceptor.intercept(makeHttpCtx({ method: 'POST', url: `/q?branchId=${BR_A}`, headers: { 'idempotency-key': IDEM_KEY }, body: { ok: 1 }, tenantContext: { libraryId: LIB_A, actorId: ACTOR } }, res), { handle: () => of({ branch: 'A' }) }),
    );
    assert.throws(
      () => interceptor.intercept(makeHttpCtx({ method: 'POST', url: `/q?branchId=${BR_B}`, headers: { 'idempotency-key': IDEM_KEY }, body: { ok: 1 }, tenantContext: { libraryId: LIB_A, actorId: ACTOR } }, res), { handle: () => of({ branch: 'B' }) }),
      (err: unknown) => err instanceof ConflictException && JSON.stringify((err as ConflictException).getResponse()).includes('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH'),
    );

    // Production without initialized PostgreSQL fails closed with 503
    const prevEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      assert.throws(
        () => new IdempotencyInterceptor(undefined).intercept(makeHttpCtx({ method: 'POST', url: '/prod', headers: { 'idempotency-key': IDEM_KEY }, body: {} }, res), { handle: () => of({}) }),
        ServiceUnavailableException,
      );
    } finally {
      if (prevEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevEnv;
    }

    // Verify inFlight cleanup on handler error, zero CREATE TABLE DDL, and expired-key DO UPDATE overwrite
    const sqlLog: string[] = [];
    const pgInterceptor = new IdempotencyInterceptor({ isInitialized: true, query: async (sql: string) => { sqlLog.push(sql); return []; } } as never);
    await assert.rejects(() => firstValueFrom(pgInterceptor.intercept(makeHttpCtx({ method: 'PATCH', url: '/y', headers: { 'idempotency-key': IDEM_KEY }, body: { ok: 1 }, tenantContext: { libraryId: LIB_A, actorId: ACTOR } }), { handle: () => throwError(() => new Error('boom')) })));
    const retryAfterFail = await firstValueFrom(pgInterceptor.intercept(makeHttpCtx({ method: 'PATCH', url: '/y', headers: { 'idempotency-key': IDEM_KEY }, body: { ok: 1 }, tenantContext: { libraryId: LIB_A, actorId: ACTOR } }), { handle: () => of({ recovered: true }) }));
    assert.deepEqual(retryAfterFail, { recovered: true });
    assert.equal(sqlLog.some((s) => /CREATE TABLE/i.test(s)), false);
    assert.equal(sqlLog.some((s) => /DO UPDATE/i.test(s) && /expires_at\s*<=\s*NOW\(\)/i.test(s)), true);

    // Optional Redis SETNX lease: BUSY -> 409, success -> acquires and releases cleanly
    let released = 0;
    const leasePort = {
      acquire: async () => ({ release: async () => { released++; return 'RELEASED' as const; } }),
    };
    const leased = new IdempotencyInterceptor({ isInitialized: true, query: async () => [] } as never, leasePort);
    const leasedOut = await firstValueFrom(leased.intercept(makeHttpCtx({ method: 'POST', url: '/lease', headers: { 'idempotency-key': IDEM_KEY }, body: { x: 1 }, tenantContext: { libraryId: LIB_A, actorId: ACTOR } }), { handle: () => of({ leased: true }) }));
    assert.deepEqual(leasedOut, { leased: true });
    assert.equal(released, 1);

    const busyLeased = new IdempotencyInterceptor({ isInitialized: true, query: async () => [] } as never, { acquire: async () => { throw new Error('IDEMPOTENCY.LEASE.BUSY'); } });
    await assert.rejects(
      () => firstValueFrom(busyLeased.intercept(makeHttpCtx({ method: 'POST', url: '/lease', headers: { 'idempotency-key': IDEM_KEY }, body: { x: 1 }, tenantContext: { libraryId: LIB_A, actorId: ACTOR } }), { handle: () => of({ leased: false }) })),
      ConflictException,
    );
  });

  it('ManagerI18nService resolves nested locale JSON with interpolation and ManagerDomainEventService validates input', () => {
    const dir = mkdtempSync(join(tmpdir(), 'mgr-i18n-'));
    try {
      mkdirSync(join(dir, 'hi'), { recursive: true });
      writeFileSync(join(dir, 'hi', 'errors.json'), JSON.stringify({ errors: { sample: { 'MANAGER.TEST.FAIL': 'Seat {{code}} nahi mili.' } } }));
      const i18n = new ManagerI18nService();
      assert.equal(i18n.translate(dir, 'hi', 'MANAGER.TEST.FAIL', 'fallback', { code: 'A-1' }), 'Seat A-1 nahi mili.');
      assert.equal(i18n.translate(dir, 'hi', 'UNKNOWN.KEY', 'Default {{name}}', { name: 'ok' }), 'Default ok');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }

    const events = new ManagerDomainEventService();
    const seen: string[] = [];
    const listener = (e: { eventName: string }) => { seen.push(e.eventName); };
    events.on('MANAGER.TEST.CREATED', listener);
    events.emit('MANAGER.TEST.CREATED', LIB_A, { id: '1' }, ACTOR);
    events.off('MANAGER.TEST.CREATED', listener);
    events.emit('MANAGER.TEST.CREATED', LIB_A, { id: '2' }, ACTOR);
    assert.deepEqual(seen, ['MANAGER.TEST.CREATED']);
    assert.throws(() => events.emit('', LIB_A, {}));
    assert.throws(() => events.emit('A.B.C', '', {}));
  });
});
