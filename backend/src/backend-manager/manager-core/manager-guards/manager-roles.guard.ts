// RESPONSIBILITY: Role-based access control guard for backend-manager (Rule 0G, Rule 83).
// FLOW: callers in manager-core -> RolesGuard

import { ForbiddenException, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';

import { MANAGER_ROLES_KEY } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const handlerRoles = Reflect.getMetadata(MANAGER_ROLES_KEY, context.getHandler()) as string[] | undefined;
    const classRoles = Reflect.getMetadata(MANAGER_ROLES_KEY, context.getClass()) as string[] | undefined;
    const requiredRoles = handlerRoles ?? classRoles;
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: { role?: string; roles?: string[] };
      tenantContext?: { roles?: readonly string[] };
    }>();

    const userRoles = request?.tenantContext?.roles ?? request?.user?.roles ?? (request?.user?.role ? [request.user.role] : []);
    const normalized = userRoles.map((r) => r.toUpperCase());
    const allowed = requiredRoles.some((role) => normalized.includes(role.toUpperCase()));
    if (!allowed) {
      throw new ForbiddenException('AUTH.ROLE.FORBIDDEN');
    }
    return true;
  }
}
