// RESPONSIBILITY: Role authorization metadata decorator for backend-superadmin controllers (Rule 0G, Rule 83).
import { SetMetadata } from '@nestjs/common';

export const SUPERADMIN_ROLES_KEY = 'roles';

export const Roles = (...roles: string[]): MethodDecorator & ClassDecorator =>
  SetMetadata(SUPERADMIN_ROLES_KEY, roles);
