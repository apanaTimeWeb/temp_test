// RESPONSIBILITY: Typed role authorization metadata decorator for backend-admin controllers (Rule 0G, Rule 83).
// FLOW: callers in admin-core -> admin-roles.decorator.ts

import { SetMetadata } from '@nestjs/common';

export enum AdminRole {
  ADMIN = 'ADMIN',
  OWNER = 'OWNER',
  LIBRARY_OWNER = 'LIBRARY_OWNER',
  LIBRARY_ADMIN = 'LIBRARY_ADMIN',
  MANAGER = 'MANAGER',
  STAFF = 'STAFF',
  SUPERADMIN = 'SUPERADMIN',
}

export const ADMIN_ROLES_KEY = 'roles';

export const Roles = (...roles: readonly (AdminRole | string)[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ADMIN_ROLES_KEY, roles);
