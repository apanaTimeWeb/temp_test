// RESPONSIBILITY: Role authorization metadata decorator for backend-manager controllers (Rule 0G, Rule 83).
import { SetMetadata } from '@nestjs/common';

export const MANAGER_ROLES_KEY = 'roles';

export const Roles = (...roles: string[]): MethodDecorator & ClassDecorator =>
  SetMetadata(MANAGER_ROLES_KEY, roles);
