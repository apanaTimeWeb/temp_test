// RESPONSIBILITY: Real NestJS HTTP runtime E2E test exercising JwtAuthGuard, RolesGuard, IdempotencyInterceptor, ValidationPipe, and ManagerNavigationShellController over loopback HTTP (A4).
// FLOW: Test creates NestExpressApplication on 127.0.0.1:0 -> real fetch() -> verifies 401/403/400/409/200 + X-Cache: IDEMPOTENCY_HIT -> closes cleanly.

import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { describe, it } from 'node:test';

import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { ManagerNavigationShellController } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-controllers/manager-navigation-shell.controller.js';
import { ManagerNavigationShellService } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { Module } from '@nestjs/common';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

const SECRET = 'e2e-loopback-hs256-secret-for-manager-runtime';
const LIB_A = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const ACTOR = '44444444-4444-4444-8444-444444444444';

function signJwt(payload, header = { alg: 'HS256', typ: 'JWT' }) {
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const s = createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url');
  return `${h}.${p}.${s}`;
}

function makeFakeDataSource() {
  const idemStore = new Map();
  let clearCalls = 0;
  return {
    getClearCalls: () => clearCalls,
    isInitialized: true,
    async query(sql, params = []) {
      if (sql.includes('SELECT payload_hash, response_body FROM public.manager_idempotency_keys')) {
        const hit = idemStore.get(params[0]);
        return hit ? [hit] : [];
      }
      if (sql.includes('INSERT INTO public.manager_idempotency_keys')) {
        idemStore.set(params[0], { payload_hash: params[6], response_body: JSON.parse(params[7]) });
        return [];
      }
      if (sql.includes('FROM public.admin_notifications n')) {
        return [{ id: ACTOR, title: 'Welcome', message: 'Test notice', category: 'General', priority: 'INFO', is_read: false, created_at: new Date('2026-12-21T00:00:00Z'), branch_name: 'Main' }];
      }
      if (sql.includes('UPDATE public.admin_notifications') && sql.includes('is_read = false')) {
        clearCalls++;
        return [{ id: ACTOR }];
      }
      return [];
    },
  };
}

describe('Manager HTTP runtime E2E (loopback NestExpressApplication)', () => {
  it('enforces 401, 403 role/branch, 400 missing Idempotency-Key, 200 GET, and 200 idempotent replay with X-Cache: IDEMPOTENCY_HIT', async () => {
    const fakeDs = makeFakeDataSource();
    const fakeLease = { acquire: async () => ({ release: async () => 'RELEASED' }) };

    class TestHttpModule {}
    Module({
      controllers: [ManagerNavigationShellController],
      providers: [
        JwtAuthGuard,
        RolesGuard,
        { provide: ConfigService, useValue: { get: (k) => (k === 'JWT_SECRET' ? SECRET : undefined) } },
        { provide: ManagerNavigationShellService, useValue: new ManagerNavigationShellService(fakeDs) },
        { provide: IdempotencyInterceptor, useValue: new IdempotencyInterceptor(fakeDs, fakeLease) },
      ],
    })(TestHttpModule);

    const app = await NestFactory.create(TestHttpModule, { logger: false });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.useGlobalFilters(new CoreApiExceptionFilter());
    await app.listen(0, '127.0.0.1');
    const addr = app.getHttpServer().address();
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const exp = Math.floor(Date.now() / 1000) + 600;
      const managerJwt = signJwt({ sub: ACTOR, libraryId: LIB_A, branchId: BR_A, role: 'MANAGER', exp });
      const staffJwt = signJwt({ sub: ACTOR, libraryId: LIB_A, branchId: BR_A, role: 'STAFF', exp });
      const algNoneJwt = signJwt({ sub: ACTOR, libraryId: LIB_A, branchId: BR_A, role: 'MANAGER', exp }, { alg: 'none', typ: 'JWT' });

      // 1. Missing JWT -> 401
      const rNoAuth = await fetch(`${baseUrl}/api/v1/manager/navigation/notifications`);
      assert.equal(rNoAuth.status, 401);

      // 2. alg:none JWT -> 401
      const rNone = await fetch(`${baseUrl}/api/v1/manager/navigation/notifications`, { headers: { Authorization: `Bearer ${algNoneJwt}` } });
      assert.equal(rNone.status, 401);

      // 3. Wrong role -> 403
      const rRole = await fetch(`${baseUrl}/api/v1/manager/navigation/notifications`, { headers: { Authorization: `Bearer ${staffJwt}` } });
      assert.equal(rRole.status, 403);

      // 4. Cross-branch query -> 403
      const rBranch = await fetch(`${baseUrl}/api/v1/manager/navigation/notifications?branchId=${BR_B}`, { headers: { Authorization: `Bearer ${managerJwt}` } });
      assert.equal(rBranch.status, 403);

      // 5. Valid GET -> 200 envelope
      const rOk = await fetch(`${baseUrl}/api/v1/manager/navigation/notifications`, { headers: { Authorization: `Bearer ${managerJwt}` } });
      assert.equal(rOk.status, 200);
      const okJson = await rOk.json();
      assert.equal(okJson.success, true);
      assert.equal(okJson.data[0].branchName, 'Main');

      // 6. POST without Idempotency-Key -> 400
      const rNoKey = await fetch(`${baseUrl}/api/v1/manager/navigation/notifications/clear-all`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${managerJwt}`, 'Content-Type': 'application/json' },
        body: '{}',
      });
      assert.equal(rNoKey.status, 400);

      // 7. POST with UUIDv4 Idempotency-Key -> 200, then replay -> 200 with X-Cache: IDEMPOTENCY_HIT & single DB update
      const idemKey = randomUUID();
      const rPost1 = await fetch(`${baseUrl}/api/v1/manager/navigation/notifications/clear-all`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${managerJwt}`, 'Idempotency-Key': idemKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(rPost1.status, 200);
      assert.equal(fakeDs.getClearCalls(), 1);

      const rPost2 = await fetch(`${baseUrl}/api/v1/manager/navigation/notifications/clear-all`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${managerJwt}`, 'Idempotency-Key': idemKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(rPost2.status, 200);
      assert.equal(rPost2.headers.get('x-cache'), 'IDEMPOTENCY_HIT');
      assert.equal(fakeDs.getClearCalls(), 1);
    } finally {
      await app.close();
    }
  });
});
