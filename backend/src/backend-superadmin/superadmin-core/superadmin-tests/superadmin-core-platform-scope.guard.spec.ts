// RESPONSIBILITY: Unit tests for SuperadminPlatformScopeGuard (fail-closed permissions when undefined or missing).

import assert from 'node:assert/strict';
import test from 'node:test';

import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';

import { SuperadminPlatformScopeGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-platform-scope.guard.js';

function createContext(user: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
    getHandler: () => (() => {}),
    getClass: () => class Dummy {},
  } as unknown as ExecutionContext;
}

test('SuperadminPlatformScopeGuard fails closed when requiredPermissions are set and user.permissions is undefined', () => {
  const reflector = {
    getAllAndOverride: () => ['superadmin.users.view'],
  } as unknown as Reflector;

  const guard = new SuperadminPlatformScopeGuard(reflector);
  assert.throws(
    () => guard.canActivate(createContext({ role: 'SUPERADMIN' })),
    (err: unknown) => err instanceof ForbiddenException,
  );
});

test('SuperadminPlatformScopeGuard allows SUPERADMIN with all required permissions and rejects non-platform roles', () => {
  const reflector = {
    getAllAndOverride: () => ['superadmin.users.view'],
  } as unknown as Reflector;

  const guard = new SuperadminPlatformScopeGuard(reflector);
  assert.equal(
    guard.canActivate(createContext({ role: 'SUPERADMIN', permissions: ['superadmin.users.view'] })),
    true,
  );

  assert.throws(
    () => guard.canActivate(createContext({ role: 'ADMIN', permissions: ['superadmin.users.view'] })),
    (err: unknown) => err instanceof ForbiddenException,
  );
});
