// RESPONSIBILITY: Role authorization metadata decorator for backend-admin controllers (Rule 0G, Rule 83).
import { SetMetadata } from '@nestjs/common';

export const ADMIN_ROLES_KEY = 'roles';

export const Roles = (...roles: string[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ADMIN_ROLES_KEY, roles);
