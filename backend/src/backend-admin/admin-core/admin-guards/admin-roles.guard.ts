// RESPONSIBILITY: Role-based access control guard for backend-admin (Rule 0G, Rule 83).
// FLOW: AdminCoreJwtAuthGuard -> AdminCoreRolesGuard -> Controller Route

import { ForbiddenException, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';

import { ADMIN_ROLES_KEY } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';

@Injectable()
export class AdminCoreRolesGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const handlerRoles = Reflect.getMetadata(ADMIN_ROLES_KEY, context.getHandler()) as string[] | undefined;
    const classRoles = Reflect.getMetadata(ADMIN_ROLES_KEY, context.getClass()) as string[] | undefined;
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

export { AdminCoreRolesGuard as RolesGuard };
