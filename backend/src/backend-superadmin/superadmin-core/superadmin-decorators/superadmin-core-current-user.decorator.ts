// RESPONSIBILITY: Extracts JWT-verified Superadmin actor context & centralized RBAC assertion (Rule 0G, Rule 39, Rule 83).
// FLOW: callers in superadmin-core -> superadmin-core-current-user.decorator.ts

import { randomUUID } from 'node:crypto';

import { createParamDecorator, ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';

const SUPERADMIN_ALLOWED_ROLES = new Set(['SUPERADMIN', 'PLATFORM_ADMIN', 'PLATFORM_SUPERADMIN']);

export function assertSuperadminActor(
  actor: { actorId?: string; roleId?: string; permissions?: readonly string[] } | undefined,
  requiredPermission?: string,
  errorCode = 'AUTH.ROLE.FORBIDDEN',
): void {
  const normalizedRole = typeof actor?.roleId === 'string' ? actor.roleId.trim().toUpperCase() : '';
  if (!actor?.actorId || !normalizedRole || !SUPERADMIN_ALLOWED_ROLES.has(normalizedRole)) {
    throw new ForbiddenException(errorCode);
  }
  if (requiredPermission && !actor.permissions?.includes(requiredPermission)) {
    throw new ForbiddenException(errorCode);
  }
}

export interface VerifiedSuperadminActor {
  readonly actorId: string;
  readonly sessionId: string;
  readonly roleId: string;
  permissions: string[];
  readonly requestId: string;
  readonly ipAddress: string;
}

export function resolveVerifiedSuperadminActor(req?: {
  user?: {
    actorId?: unknown;
    sessionId?: unknown;
    roleId?: unknown;
    roles?: unknown;
    permissions?: unknown;
    requestId?: unknown;
  };
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
}): VerifiedSuperadminActor {
  const user = req?.user;
  if (!user || typeof user.actorId !== 'string' || user.actorId.trim().length === 0) {
    throw new UnauthorizedException('AUTH.ACTOR_CONTEXT.MISSING');
  }
  const roleId =
    typeof user.roleId === 'string' && user.roleId.trim().length > 0
      ? user.roleId
      : Array.isArray(user.roles) && typeof user.roles[0] === 'string'
        ? user.roles[0]
        : '';
  if (!roleId) {
    throw new UnauthorizedException('AUTH.ROLE_CONTEXT.MISSING');
  }
  const sessionId =
    typeof user.sessionId === 'string' && user.sessionId.trim().length > 0
      ? user.sessionId
      : 'jwt-session';
  const permissions = Array.isArray(user.permissions)
    ? user.permissions.filter((p): p is string => typeof p === 'string')
    : [];
  const rawReqId = user.requestId ?? req?.headers?.['x-request-id'];
  const requestId =
    typeof rawReqId === 'string' && rawReqId.trim().length > 0
      ? rawReqId
      : Array.isArray(rawReqId) && typeof rawReqId[0] === 'string'
        ? rawReqId[0]
        : randomUUID();

  return {
    actorId: user.actorId,
    sessionId,
    roleId,
    permissions,
    requestId,
    ipAddress: typeof req?.ip === 'string' && req.ip.length > 0 ? req.ip : '0.0.0.0',
  };
}

export const SuperadminActor = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): VerifiedSuperadminActor => {
    const req = ctx.switchToHttp().getRequest<{
      user?: Record<string, unknown>;
      headers?: Record<string, string | string[] | undefined>;
    }>();
    return resolveVerifiedSuperadminActor(req);
  },
);
