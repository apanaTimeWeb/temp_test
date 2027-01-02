// RESPONSIBILITY: JWT authentication guard & TenantContext hydration for backend-superadmin (Rule 0G, Rule 39, Rule 83).
// FLOW: callers in superadmin-core -> SuperadminJwtAuthGuard

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

import {
  Inject,
  Injectable,
  Optional,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { parseBearer } from '@/core/http/services/core-platform-request.service.js';

interface VerifiedSuperadminJwtHeader {
  alg?: unknown;
  typ?: unknown;
}

interface VerifiedSuperadminJwtPayload {
  sub?: unknown;
  actorId?: unknown;
  role?: unknown;
  roles?: unknown;
  exp?: unknown;
}

@Injectable()
export class SuperadminJwtAuthGuard implements CanActivate {
  constructor(
    @Optional() private readonly configService?: ConfigService,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private verifyAndDecode(token: string, secret?: string): VerifiedSuperadminJwtPayload {
    if (!secret || secret.trim().length === 0) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    const [headerB64, payloadB64, sigB64] = parts;
    let header: VerifiedSuperadminJwtHeader;
    try {
      header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as VerifiedSuperadminJwtHeader;
    } catch {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    if (!header || header.alg !== 'HS256') {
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
      return JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as VerifiedSuperadminJwtPayload;
    } catch {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers?: Record<string, string | string[] | undefined>;
      user?: Record<string, unknown>;
    }>();

    let token: string;
    try {
      token = parseBearer(request?.headers?.authorization);
    } catch {
      throw new UnauthorizedException('AUTH.TOKEN.MISSING');
    }

    const secret = this.configService?.get<string>('JWT_SECRET');
    const payload = this.verifyAndDecode(token, secret);
    const rawTokenType = (payload as { tokenType?: unknown }).tokenType;
    if (rawTokenType === 'refresh' || rawTokenType === 'mfa_challenge') {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
      throw new UnauthorizedException('AUTH.TOKEN.INVALID');
    }
    if (payload.exp * 1000 <= Date.now()) {
      throw new UnauthorizedException('AUTH.TOKEN.EXPIRED');
    }

    const roles: string[] = Array.isArray(payload.roles)
      ? payload.roles.filter((r): r is string => typeof r === 'string')
      : typeof payload.role === 'string'
        ? [payload.role]
        : [];
    const actorId = typeof payload.sub === 'string' ? payload.sub : typeof payload.actorId === 'string' ? payload.actorId : undefined;
    const rawSessionId = (payload as { sid?: unknown; sessionId?: unknown }).sid ?? (payload as { sessionId?: unknown }).sessionId;
    const sessionId = typeof rawSessionId === 'string' ? rawSessionId : undefined;
    const roleId = typeof payload.role === 'string' ? payload.role : roles[0];

    let permissions: string[] = [];
    if (this.authContext) {
      if (!actorId || !roleId) {
        throw new UnauthorizedException('AUTH.ACTOR_CONTEXT.MISSING');
      }
      const verified = await this.authContext.authorizeRequest({
        actorId,
        sessionId,
        role: roleId,
      });
      permissions = [...verified.permissions];
    } else if (process.env.NODE_ENV === 'production') {
      throw new UnauthorizedException('AUTH.ACTOR_CONTEXT.UNAVAILABLE');
    } else {
      const rawPerms = (payload as { permissions?: unknown }).permissions;
      permissions = Array.isArray(rawPerms) ? rawPerms.filter((p): p is string => typeof p === 'string') : [];
    }

    const reqIdRaw = request?.headers?.['x-request-id'];
    const requestId = (Array.isArray(reqIdRaw) ? reqIdRaw[0] : reqIdRaw) || randomUUID();
    const expiresAtMs = payload.exp * 1000;
    request.user = { ...payload, actorId, sessionId, roleId, permissions, roles, requestId, expiresAtMs };
    return true;
  }
}
