// RESPONSIBILITY: Role enum and authorization metadata decorator for backend-superadmin controllers (Rule 0G, Rule 83).
// FLOW: callers in superadmin-core -> superadmin-core-roles.decorator.ts

import { SetMetadata } from '@nestjs/common';

export enum UserRole {
  SUPERADMIN = 'SUPERADMIN',
  PLATFORM_ADMIN = 'PLATFORM_ADMIN',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  STAFF = 'STAFF',
}

export const SUPERADMIN_ROLES_KEY = 'roles';

export const Roles = (...roles: (UserRole | string)[]): MethodDecorator & ClassDecorator =>
  SetMetadata(SUPERADMIN_ROLES_KEY, roles);
