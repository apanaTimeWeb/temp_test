// RESPONSIBILITY: JWT authentication guard & TenantContext hydration for backend-manager (Rule 0G, Rule 39, Rule 83).
// FLOW: callers in manager-core -> JwtAuthGuard

import { createHmac, timingSafeEqual } from 'node:crypto';

import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Optional,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { uuid } from '@/core/database/database-policy.js';
import { parseBearer } from '@/core/http/services/core-platform-request.service.js';

import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

interface VerifiedJwtPayload {
  sub?: unknown;
  actorId?: unknown;
  sessionId?: unknown;
  sid?: unknown;
  libraryId?: unknown;
  tenantId?: unknown;
  branchId?: unknown;
  role?: unknown;
  roles?: unknown;
  exp?: unknown;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Optional() private readonly configService?: ConfigService,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private verifyAndDecode(token: string, secret?: string): VerifiedJwtPayload {
    if (!secret || secret.trim().length === 0) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const [headerB64, payloadB64, sigB64] = parts;
    const expected = createHmac('sha256', secret)
      .update(`${headerB64}.${payloadB64}`)
      .digest('base64url');
    const actualBuf = Buffer.from(sigB64);
    const expectedBuf = Buffer.from(expected);
    if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    try {
      return JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as VerifiedJwtPayload;
    } catch {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers?: Record<string, string | string[] | undefined>;
      query?: Record<string, unknown>;
      body?: Record<string, unknown>;
      user?: Record<string, unknown>;
      tenantContext?: ManagerTenantContext;
    }>();

    let token: string;
    try {
      token = parseBearer(request?.headers?.authorization);
    } catch {
      throw new UnauthorizedException('AUTH.TOKEN.MISSING');
    }

    const secret = this.configService?.get<string>('JWT_SECRET');
    const payload = this.verifyAndDecode(token, secret);
    if ((payload as { tokenType?: unknown }).tokenType === 'refresh') {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) {
      throw new UnauthorizedException('AUTH.TOKEN.EXPIRED');
    }

    const libraryIdRaw = payload.libraryId ?? payload.tenantId;
    if (!uuid(libraryIdRaw)) {
      throw new UnauthorizedException('AUTH.TENANT_CONTEXT.MISSING');
    }

    const headerTenantRaw = request?.headers?.['x-library-id'];
    const headerTenant = Array.isArray(headerTenantRaw) ? headerTenantRaw[0] : headerTenantRaw;
    if (typeof headerTenant === 'string') {
      const trimmedTenant = headerTenant.trim();
      if (!uuid(trimmedTenant)) {
        throw new BadRequestException('AUTH.INVALID_LIBRARY_ID');
      }
      if (trimmedTenant.toLowerCase() !== libraryIdRaw.toLowerCase()) {
        throw new ForbiddenException('AUTH.TENANT_CONTEXT.MISMATCH');
      }
    }

    const roles: string[] = Array.isArray(payload.roles)
      ? payload.roles.filter((r): r is string => typeof r === 'string')
      : typeof payload.role === 'string'
        ? [payload.role]
        : [];

    const actorId = typeof payload.sub === 'string' ? payload.sub : typeof payload.actorId === 'string' ? payload.actorId : undefined;
    if (!uuid(actorId)) {
      throw new UnauthorizedException('AUTH.ACTOR_CONTEXT.MISSING');
    }
    if (roles.length === 0) {
      throw new ForbiddenException('AUTH.ROLE.FORBIDDEN');
    }
    const branchId = typeof payload.branchId === 'string' && uuid(payload.branchId) ? payload.branchId : undefined;

    if (branchId) {
      const qBranch = typeof request?.query?.branchId === 'string' ? request.query.branchId.trim() : undefined;
      const bBranch =
        request?.body && typeof request.body === 'object' && typeof (request.body as Record<string, unknown>).branchId === 'string'
          ? String((request.body as Record<string, unknown>).branchId).trim()
          : undefined;
      if ((qBranch && qBranch.toLowerCase() !== branchId.toLowerCase()) || (bBranch && bBranch.toLowerCase() !== branchId.toLowerCase())) {
        throw new ForbiddenException('AUTH.BRANCH_SCOPE.FORBIDDEN');
      }
      if (request?.query && typeof request.query === 'object' && !qBranch) {
        request.query.branchId = branchId;
      }
      if (request?.body && typeof request.body === 'object' && !bBranch && 'branchId' in request.body) {
        (request.body as Record<string, unknown>).branchId = branchId;
      }
    }

    const rawSessionId = payload.sid ?? payload.sessionId;
    const sessionId = typeof rawSessionId === 'string' ? rawSessionId : undefined;
    const primaryRole = typeof payload.role === 'string' ? payload.role : roles[0]!;

    let permissions: string[] = [];
    if (this.authContext) {
      const verified = await this.authContext.authorizeRequest({
        actorId,
        sessionId,
        role: primaryRole,
        libraryId: libraryIdRaw,
        branchId,
      });
      permissions = [...verified.permissions];
    }

    request.user = { ...payload, actorId, sessionId, libraryId: libraryIdRaw, branchId, roles, permissions };
    request.tenantContext = { libraryId: libraryIdRaw, actorId, branchId, roles };
    return true;
  }
}
