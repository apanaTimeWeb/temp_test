// RESPONSIBILITY: Enforces platform-level superadmin scope and declared platform permissions on incoming requests.
// FLOW: Request -> SuperadminJwtAuthGuard -> SuperadminPlatformScopeGuard -> Controller

import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { SUPERADMIN_PLATFORM_PERMISSIONS_KEY } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-platform-permissions.decorator.js';
import { UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

interface AuthenticatedPlatformUser {
  role?: string;
  permissions?: readonly string[];
  scope?: string;
}

@Injectable()
export class SuperadminPlatformScopeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedPlatformUser }>();
    const user = request?.user;
    if (!user) {
      throw new ForbiddenException('AUTH.PLATFORM_ACTOR.REQUIRED');
    }

    const role = String(user.role ?? '').toUpperCase();
    if (role !== UserRole.SUPERADMIN && role !== UserRole.PLATFORM_ADMIN) {
      throw new ForbiddenException('AUTH.PLATFORM_SCOPE.FORBIDDEN');
    }

    const requiredPermissions =
      this.reflector.getAllAndOverride<string[]>(SUPERADMIN_PLATFORM_PERMISSIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    if (requiredPermissions.length > 0 && Array.isArray(user.permissions)) {
      const granted = new Set(user.permissions);
      const hasAll = requiredPermissions.every((perm) => granted.has(perm));
      if (!hasAll) {
        throw new ForbiddenException('AUTH.PERMISSION.FORBIDDEN');
      }
    }

    return true;
  }
}
