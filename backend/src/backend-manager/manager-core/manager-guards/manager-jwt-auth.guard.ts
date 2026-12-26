// RESPONSIBILITY: Strict HS256 JWT authentication guard & TenantContext hydration for backend-manager (Rules 0G, 13, 39, 83).
// FLOW: HTTP request -> JwtAuthGuard -> verified request.user & request.tenantContext -> Controller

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

interface JwtHeader {
  alg?: unknown;
  typ?: unknown;
}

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
  tokenType?: unknown;
  exp?: unknown;
  nbf?: unknown;
  iss?: unknown;
  aud?: unknown;
}

const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;

/**
 * Verifies HS256 access tokens, optional iss/aud claims, expiry, nbf, tenant/branch scope,
 * and hydrates verified `request.user` and `request.tenantContext`.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Optional() private readonly configService?: ConfigService,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private decodeJsonSegment<T>(segment: string): T {
    if (!segment || !BASE64URL_RE.test(segment)) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    try {
      return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as T;
    } catch {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
  }

  private verifyAndDecode(token: string, secret?: string): VerifiedJwtPayload {
    if (!secret || secret.trim().length === 0) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const [headerB64, payloadB64, sigB64] = parts;
    if (!headerB64 || !payloadB64 || !sigB64 || !BASE64URL_RE.test(sigB64)) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }

    const header = this.decodeJsonSegment<JwtHeader>(headerB64);
    if (header.alg !== 'HS256') {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    if (header.typ !== undefined && header.typ !== 'JWT') {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }

    const expected = createHmac('sha256', secret).update(`${headerB64}.${payloadB64}`).digest('base64url');
    const actualBuf = Buffer.from(sigB64);
    const expectedBuf = Buffer.from(expected);
    if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    return this.decodeJsonSegment<VerifiedJwtPayload>(payloadB64);
  }

  private assertClaims(payload: VerifiedJwtPayload): void {
    if (payload.tokenType !== undefined && payload.tokenType !== 'access') {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const nowMs = Date.now();
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp * 1000 <= nowMs) {
      throw new UnauthorizedException('AUTH.TOKEN.EXPIRED');
    }
    if (payload.nbf !== undefined && (typeof payload.nbf !== 'number' || !Number.isFinite(payload.nbf) || payload.nbf * 1000 > nowMs)) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const expectedIssuer = this.configService?.get<string>('JWT_ISSUER')?.trim();
    if (expectedIssuer && payload.iss !== expectedIssuer) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const expectedAudience = this.configService?.get<string>('JWT_AUDIENCE')?.trim();
    if (expectedAudience) {
      const audMatch = typeof payload.aud === 'string'
        ? payload.aud === expectedAudience
        : Array.isArray(payload.aud) && payload.aud.includes(expectedAudience);
      if (!audMatch) {
        throw new UnauthorizedException('AUTH.TOKEN.INVALID');
      }
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers?: Record<string, string | string[] | undefined>;
      params?: Record<string, unknown>;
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

    const payload = this.verifyAndDecode(token, this.configService?.get<string>('JWT_SECRET'));
    this.assertClaims(payload);

    const libraryIdRaw = payload.libraryId ?? payload.tenantId;
    if (!uuid(libraryIdRaw)) {
      throw new UnauthorizedException('AUTH.TENANT_CONTEXT.MISSING');
    }

    const headerTenantRaw = request?.headers?.['x-library-id'];
    const headerTenant = Array.isArray(headerTenantRaw) ? headerTenantRaw[0] : headerTenantRaw;
    if (typeof headerTenant === 'string') {
      const trimmedTenant = headerTenant.trim();
      if (!uuid(trimmedTenant)) throw new BadRequestException('AUTH.INVALID_LIBRARY_ID');
      if (trimmedTenant.toLowerCase() !== libraryIdRaw.toLowerCase()) {
        throw new ForbiddenException('AUTH.TENANT_CONTEXT.MISMATCH');
      }
    }

    const roles: string[] = Array.isArray(payload.roles)
      ? payload.roles.filter((r): r is string => typeof r === 'string')
      : typeof payload.role === 'string' ? [payload.role] : [];
    const actorId = typeof payload.sub === 'string' ? payload.sub : typeof payload.actorId === 'string' ? payload.actorId : undefined;
    if (!uuid(actorId)) throw new UnauthorizedException('AUTH.ACTOR_CONTEXT.MISSING');
    if (roles.length === 0) throw new ForbiddenException('AUTH.ROLE.FORBIDDEN');

    const rawBranchId = payload.branchId;
    if (rawBranchId !== undefined && rawBranchId !== null && (typeof rawBranchId !== 'string' || !uuid(rawBranchId))) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const branchId = typeof rawBranchId === 'string' && uuid(rawBranchId) ? rawBranchId : undefined;
    if (branchId) {
      const pBranch = typeof request?.params?.branchId === 'string' ? request.params.branchId.trim() : undefined;
      const qBranch = typeof request?.query?.branchId === 'string' ? request.query.branchId.trim() : undefined;
      const bBranch = request?.body && typeof request.body === 'object' && typeof request.body.branchId === 'string'
        ? request.body.branchId.trim() : undefined;
      if (
        (pBranch && pBranch.toLowerCase() !== branchId.toLowerCase()) ||
        (qBranch && qBranch.toLowerCase() !== branchId.toLowerCase()) ||
        (bBranch && bBranch.toLowerCase() !== branchId.toLowerCase())
      ) {
        throw new ForbiddenException('AUTH.BRANCH_SCOPE.FORBIDDEN');
      }
      if (request?.query && typeof request.query === 'object' && !qBranch) request.query.branchId = branchId;
      if (request?.body && typeof request.body === 'object' && !bBranch && 'branchId' in request.body) request.body.branchId = branchId;
    }

    const rawSessionId = payload.sid ?? payload.sessionId;
    const sessionId = typeof rawSessionId === 'string' ? rawSessionId : undefined;
    const primaryRole = typeof payload.role === 'string' ? payload.role : roles[0]!;

    let permissions: string[] = [];
    if (this.authContext) {
      const verified = await this.authContext.authorizeRequest({ actorId, sessionId, role: primaryRole, libraryId: libraryIdRaw, branchId });
      permissions = [...verified.permissions];
    }

    request.user = { ...payload, actorId, sessionId, libraryId: libraryIdRaw, branchId, roles, permissions };
    request.tenantContext = { libraryId: libraryIdRaw, actorId, branchId, roles };
    return true;
  }
}
