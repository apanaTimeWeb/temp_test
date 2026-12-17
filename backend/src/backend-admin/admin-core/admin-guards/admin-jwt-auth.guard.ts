// RESPONSIBILITY: Fail-closed JWT authentication guard & TenantContext hydration for backend-admin (Rule 0G, Rule 39, Rule 83).
// FLOW: HTTP Request -> AdminCoreJwtAuthGuard -> Actor/Session/Tenant verification -> request.tenantContext

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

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

import type { DataSource } from 'typeorm';
import type { AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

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
export class AdminCoreJwtAuthGuard implements CanActivate {
  constructor(
    @Optional() private readonly configService?: ConfigService,
    @Optional() private readonly dataSource?: DataSource,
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
    let header: { alg?: unknown; typ?: unknown };
    try {
      header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as { alg?: unknown; typ?: unknown };
    } catch {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    if (header.alg !== 'HS256') {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }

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
      user?: Record<string, unknown>;
      tenantContext?: AdminTenantContext;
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
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp * 1000 <= Date.now()) {
      throw new UnauthorizedException('AUTH.TOKEN.EXPIRED');
    }

    const libraryIdRaw = payload.libraryId ?? payload.tenantId;
    if (!uuid(libraryIdRaw)) {
      throw new UnauthorizedException('AUTH.TENANT_CONTEXT.MISSING');
    }

    const actorId = typeof payload.sub === 'string' ? payload.sub : typeof payload.actorId === 'string' ? payload.actorId : undefined;
    if (!uuid(actorId)) {
      throw new UnauthorizedException('AUTH.ACTOR.MISSING');
    }

    const branchId = typeof payload.branchId === 'string' ? payload.branchId : undefined;
    if (branchId !== undefined && !uuid(branchId)) {
      throw new UnauthorizedException('AUTH.BRANCH_CONTEXT.INVALID');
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
    const rawSessionId = payload.sid ?? payload.sessionId;
    const sessionId = typeof rawSessionId === 'string' ? rawSessionId : undefined;
    const primaryRole = typeof payload.role === 'string' ? payload.role : roles[0] ?? 'ADMIN';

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
    } else if (this.dataSource?.isInitialized) {
      const actors = (await this.dataSource.query(
        'SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1',
        [actorId],
      )) as { id: string }[];
      if (actors.length === 0) {
        throw new UnauthorizedException('AUTH.ACTOR.INVALID');
      }
      const libs = (await this.dataSource.query(
        "SELECT id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL AND status <> 'SUSPENDED' LIMIT 1",
        [libraryIdRaw],
      )) as { id: string }[];
      if (libs.length === 0) {
        throw new ForbiddenException('AUTH.TENANT_CONTEXT.FORBIDDEN');
      }
    }

    const reqIdRaw = request?.headers?.['x-request-id'];
    const requestId = (Array.isArray(reqIdRaw) ? reqIdRaw[0] : reqIdRaw) || randomUUID();

    request.user = { ...payload, actorId, sessionId, libraryId: libraryIdRaw, branchId, roles, permissions, requestId };
    request.tenantContext = { libraryId: libraryIdRaw, actorId, branchId, roles };
    return true;
  }
}

export { AdminCoreJwtAuthGuard as JwtAuthGuard };
