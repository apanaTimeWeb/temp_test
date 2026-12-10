// RESPONSIBILITY: Typed role authorization metadata decorator for backend-manager controllers (Rule 0G, Rule 83).
// FLOW: callers in manager-core -> manager-roles.decorator.ts

import { SetMetadata } from '@nestjs/common';

export enum ManagerRole {
  MANAGER = 'MANAGER',
  BRANCH_MANAGER = 'BRANCH_MANAGER',
  ADMIN = 'ADMIN',
  OWNER = 'OWNER',
  LIBRARY_OWNER = 'LIBRARY_OWNER',
  LIBRARY_ADMIN = 'LIBRARY_ADMIN',
  STAFF = 'STAFF',
  SUPERADMIN = 'SUPERADMIN',
}

export const MANAGER_ROLES_KEY = 'roles';

export const Roles = (...roles: readonly (ManagerRole | string)[]): MethodDecorator & ClassDecorator =>
  SetMetadata(MANAGER_ROLES_KEY, roles);
