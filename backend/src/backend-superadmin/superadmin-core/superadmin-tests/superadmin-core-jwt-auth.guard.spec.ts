// RESPONSIBILITY: Unit tests for SuperadminJwtAuthGuard (alg=HS256, signature verification, required exp, expiration).

import { createHmac } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';

import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';

const SECRET = 'test-superadmin-jwt-secret-key';

function signJwt(header: Record<string, unknown>, payload: Record<string, unknown>, secret = SECRET): string {
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', secret).update(`${h}.${p}`).digest('base64url');
  return `${h}.${p}.${sig}`;
}

function mockContext(authorization?: string): { ctx: ExecutionContext; req: { headers: Record<string, string | undefined>; user?: Record<string, unknown> } } {
  const req = { headers: { authorization } as Record<string, string | undefined>, user: undefined as Record<string, unknown> | undefined };
  const ctx = {
    switchToHttp: () => ({
      getRequest: () => req,
    }),
  } as unknown as ExecutionContext;
  return { ctx, req };
}

test('SuperadminJwtAuthGuard accepts valid HS256 JWT with future exp and hydrates req.user', async () => {
  const guard = new SuperadminJwtAuthGuard({ get: () => SECRET } as unknown as ConfigService);
  const token = signJwt(
    { alg: 'HS256', typ: 'JWT' },
    { sub: 'sa-1', role: 'SUPERADMIN', permissions: ['superadmin.audit.view'], exp: Math.floor(Date.now() / 1000) + 3600 },
  );
  const { ctx, req } = mockContext(`Bearer ${token}`);
  assert.equal(await guard.canActivate(ctx), true);
  assert.equal(req.user?.actorId, 'sa-1');
  assert.equal(req.user?.roleId, 'SUPERADMIN');
});

test('SuperadminJwtAuthGuard rejects non-HS256 alg and missing or expired exp', async () => {
  const guard = new SuperadminJwtAuthGuard({ get: () => SECRET } as unknown as ConfigService);

  const noneAlgToken = signJwt(
    { alg: 'none', typ: 'JWT' },
    { sub: 'sa-1', role: 'SUPERADMIN', exp: Math.floor(Date.now() / 1000) + 3600 },
  );
  await assert.rejects(
    () => guard.canActivate(mockContext(`Bearer ${noneAlgToken}`).ctx),
    (err: unknown) => err instanceof UnauthorizedException,
  );

  const noExpToken = signJwt({ alg: 'HS256', typ: 'JWT' }, { sub: 'sa-1', role: 'SUPERADMIN' });
  await assert.rejects(
    () => guard.canActivate(mockContext(`Bearer ${noExpToken}`).ctx),
    (err: unknown) => err instanceof UnauthorizedException,
  );

  const expiredToken = signJwt(
    { alg: 'HS256', typ: 'JWT' },
    { sub: 'sa-1', role: 'SUPERADMIN', exp: Math.floor(Date.now() / 1000) - 60 },
  );
  await assert.rejects(
    () => guard.canActivate(mockContext(`Bearer ${expiredToken}`).ctx),
    (err: unknown) => err instanceof UnauthorizedException,
  );
});
