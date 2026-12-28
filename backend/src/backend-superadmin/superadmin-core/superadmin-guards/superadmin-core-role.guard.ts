// RESPONSIBILITY: Role-based access control guard for backend-superadmin (Rule 0G, Rule 83).
// FLOW: callers in superadmin-core -> SuperadminRolesGuard

import { ForbiddenException, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';

import { SUPERADMIN_ROLES_KEY } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

@Injectable()
export class SuperadminRolesGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const handlerRoles = Reflect.getMetadata(SUPERADMIN_ROLES_KEY, context.getHandler()) as string[] | undefined;
    const classRoles = Reflect.getMetadata(SUPERADMIN_ROLES_KEY, context.getClass()) as string[] | undefined;
    const requiredRoles = handlerRoles ?? classRoles;
    if (!requiredRoles || requiredRoles.length === 0) {
      throw new ForbiddenException('AUTH.ROLE.METADATA_MISSING');
    }

    const request = context.switchToHttp().getRequest<{
      user?: { role?: string; roles?: string[] };
    }>();
    const userRoles = request?.user?.roles ?? (request?.user?.role ? [request.user.role] : []);
    const normalized = userRoles.map((r) => r.toUpperCase());
    const allowed = requiredRoles.some((role) => normalized.includes(role.toUpperCase()));
    if (!allowed) {
      throw new ForbiddenException('AUTH.ROLE.FORBIDDEN');
    }
    return true;
  }
}
