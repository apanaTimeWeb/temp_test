// RESPONSIBILITY: Behavioral unit tests for SuperadminRolesGuard (Rule 0G, Rule 83).

import assert from 'node:assert/strict';
import test from 'node:test';

import { ForbiddenException, type ExecutionContext } from '@nestjs/common';

import { Roles, SUPERADMIN_ROLES_KEY, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';

function createContext(handlerRoles: string[] | undefined, classRoles: string[] | undefined, user: unknown): ExecutionContext {
  const handler = () => {};
  class Dummy {}
  if (handlerRoles) Reflect.defineMetadata(SUPERADMIN_ROLES_KEY, handlerRoles, handler);
  if (classRoles) Reflect.defineMetadata(SUPERADMIN_ROLES_KEY, classRoles, Dummy);
  return {
    getHandler: () => handler,
    getClass: () => Dummy,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

test('SuperadminRolesGuard allows when no role metadata is defined', () => {
  const guard = new SuperadminRolesGuard();
  assert.equal(guard.canActivate(createContext(undefined, undefined, { role: 'STAFF' })), true);
});

test('SuperadminRolesGuard enforces case-insensitive role matching and handler overrides class metadata', () => {
  const guard = new SuperadminRolesGuard();
  assert.equal(guard.canActivate(createContext(undefined, [UserRole.SUPERADMIN], { roles: ['superadmin'] })), true);
  assert.equal(guard.canActivate(createContext([UserRole.PLATFORM_ADMIN], [UserRole.SUPERADMIN], { role: 'platform_admin' })), true);
  assert.throws(
    () => guard.canActivate(createContext([UserRole.SUPERADMIN], undefined, { role: 'ADMIN' })),
    (err: unknown) => err instanceof ForbiddenException,
  );
  assert.throws(
    () => guard.canActivate(createContext([UserRole.SUPERADMIN], undefined, undefined)),
    (err: unknown) => err instanceof ForbiddenException,
  );
});

test('Roles decorator stores metadata cleanly on methods', () => {
  class Sample {
    @Roles(UserRole.SUPERADMIN)
    run(): void {}
  }
  const meta = Reflect.getMetadata(SUPERADMIN_ROLES_KEY, Sample.prototype.run) as string[];
  assert.deepEqual(meta, [UserRole.SUPERADMIN]);
});
