// RESPONSIBILITY: Unit tests for CoreMustChangePasswordGuard (SEC-02).
// FLOW: node --test -> CoreMustChangePasswordGuard -> verified HS256 JWT claims

import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { describe, it } from 'node:test';

import { ForbiddenException, HttpStatus, type ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

import { CoreMustChangePasswordGuard } from '@/core/http/guards/core-must-change-password.guard.js';

const SECRET = 'unit-test-secret-key-for-must-change-pw';

function signToken(claims: Record<string, unknown>, secret = SECRET): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function makeCtx(method: string, path: string, headers: Record<string, string> = {}, user?: Record<string, unknown>): ExecutionContext {
  const req = { method, path, url: path, headers, user, requestId: 'req-sec-02' };
  return {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe('CoreMustChangePasswordGuard', () => {
  const config = { get: (k: string) => (k === 'JWT_SECRET' ? SECRET : undefined) } as unknown as ConfigService;
  const guard = new CoreMustChangePasswordGuard(config);

  it('blocks non-allowlisted routes with 403 AUTH.PASSWORD_CHANGE_REQUIRED when mustChangePassword is true', () => {
    const token = signToken({ sub: 'u1', mustChangePassword: true, exp: Math.floor(Date.now() / 1000) + 600 });
    assert.throws(
      () => guard.canActivate(makeCtx('GET', '/api/v1/admin/members', { authorization: `Bearer ${token}` })),
      (err: unknown) => {
        assert.ok(err instanceof ForbiddenException);
        assert.equal(err.getStatus(), HttpStatus.FORBIDDEN);
        const body = err.getResponse() as { errorCode: string };
        assert.equal(body.errorCode, 'AUTH.PASSWORD_CHANGE_REQUIRED');
        return true;
      },
    );
  });

  it('allows auth, health, docs, OPTIONS, and password-change routes even when mustChangePassword is true', () => {
    const token = signToken({ sub: 'u1', mustChangePassword: true, exp: Math.floor(Date.now() / 1000) + 600 });
    const headers = { authorization: `Bearer ${token}` };
    for (const [method, path] of [
      ['POST', '/auth/logout'],
      ['POST', '/api/v1/auth/refresh'],
      ['PATCH', '/api/v1/admin/settings/profile/password'],
      ['PATCH', '/api/v1/manager/settings/security/password'],
      ['POST', '/api/v1/superadmin/libraries/profile/password'],
      ['GET', '/health/live'],
      ['GET', '/docs'],
      ['OPTIONS', '/api/v1/admin/members'],
    ] as const) {
      assert.equal(guard.canActivate(makeCtx(method, path, headers)), true);
    }
  });

  it('passes through when token is absent, invalid signature, or mustChangePassword is false', () => {
    const wrongSig = signToken({ sub: 'u1', mustChangePassword: true, exp: Math.floor(Date.now() / 1000) + 600 }, 'wrong-secret');
    const normal = signToken({ sub: 'u1', mustChangePassword: false, exp: Math.floor(Date.now() / 1000) + 600 });
    assert.equal(guard.canActivate(makeCtx('GET', '/api/v1/admin/members')), true);
    assert.equal(guard.canActivate(makeCtx('GET', '/api/v1/admin/members', { authorization: `Bearer ${wrongSig}` })), true);
    assert.equal(guard.canActivate(makeCtx('GET', '/api/v1/admin/members', { authorization: `Bearer ${normal}` })), true);
  });
});
