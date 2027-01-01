// RESPONSIBILITY: Global NestJS guard blocking routes when a verified access JWT carries mustChangePassword === true (SEC-02).
// FLOW: HTTP Request -> CoreMustChangePasswordGuard -> allowlisted auth/password/health/docs OR 403 AUTH.PASSWORD_CHANGE_REQUIRED

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

import { Injectable, Optional, type CanActivate, type ExecutionContext, ForbiddenException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { resolveRuntimeJwtSecret } from '@/core/security/core-jwt-secret.helper.js';

const ALLOWLISTED_PATH_PATTERNS: readonly RegExp[] = [
  /^\/(?:api\/v1\/|api\/)?auth(?:\/|$)/i,
  /^\/health(?:\/|$)/i,
  /^\/docs(?:\/|$)/i,
  /^\/(?:api\/v1\/)?admin\/settings\/profile\/password$/i,
  /^\/(?:api\/v1\/)?manager\/[a-z0-9/_-]+\/password$/i,
  /^\/(?:api\/v1\/)?superadmin\/[a-z0-9/_-]+\/password$/i,
];

const MFA_ENROLLMENT_GET_ALLOWLIST: readonly RegExp[] = [
  /^\/(?:api\/v1\/)?admin\/settings\/security(?:\/policy)?$/i,
  /^\/(?:api\/v1\/)?admin\/settings\/security\/mfa\/status$/i,
  /^\/(?:api\/v1\/)?manager\/settings\/security$/i,
  /^\/(?:api\/v1\/)?superadmin\/security\/mfa(?:\/self\/status)?$/i,
  /^\/(?:api\/v1\/)?admin\/navigation\/(?:entitlements|branches|notifications)$/i,
  /^\/(?:api\/v1\/)?manager\/navigation\/(?:entitlements|branches|notifications|profile)$/i,
  /^\/(?:api\/v1\/)?admin\/settings\/profile$/i,
];

const MFA_ENROLLMENT_POST_ALLOWLIST: readonly RegExp[] = [
  /^\/(?:api\/v1\/)?admin\/settings\/security\/mfa\/(?:setup|verify)$/i,
  /^\/(?:api\/v1\/)?manager\/settings\/security\/mfa\/(?:setup|verify)$/i,
  /^\/(?:api\/v1\/)?superadmin\/security\/mfa\/self\/(?:setup|verify)$/i,
];

function isMfaEnrollmentAllowed(method: string | undefined, path: string): boolean {
  const m = (method ?? '').toUpperCase();
  if (isAllowlistedRoute(m, path)) return true;
  if (m === 'GET') return MFA_ENROLLMENT_GET_ALLOWLIST.some((p) => p.test(path));
  if (m === 'POST') return MFA_ENROLLMENT_POST_ALLOWLIST.some((p) => p.test(path));
  return false;
}

interface GuardRequest {
  readonly method?: string;
  readonly originalUrl?: string;
  readonly url?: string;
  readonly path?: string;
  readonly requestId?: string;
  readonly headers?: Record<string, string | string[] | undefined>;
  readonly user?: { readonly mustChangePassword?: unknown; readonly mfaEnrollmentRequired?: unknown };
}

function normalizeRequestPath(req: GuardRequest | undefined): string {
  const raw = req?.path ?? req?.originalUrl ?? req?.url ?? '';
  const withoutQuery = raw.split('?')[0]?.trim() ?? '';
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery;
}

function isAllowlistedRoute(method: string | undefined, path: string): boolean {
  if ((method ?? '').toUpperCase() === 'OPTIONS') return true;
  return ALLOWLISTED_PATH_PATTERNS.some((pattern) => pattern.test(path));
}

function extractBearerToken(headerValue: string | string[] | undefined): string | null {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (!raw || typeof raw !== 'string') return null;
  const match = /^Bearer\s+(\S+)$/i.exec(raw.trim());
  return match ? match[1] : null;
}

function verifyAccessJwtClaims(token: string, secret: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: unknown };
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as { alg?: unknown };
  } catch {
    return null;
  }
  if (!header || header.alg !== 'HS256') return null;
  const expectedSig = createHmac('sha256', secret).update(`${headerB64}.${payloadB64}`).digest('base64url');
  const actualBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }
  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!claims || claims.tokenType === 'refresh') return null;
  if (typeof claims.exp === 'number' && Number.isFinite(claims.exp) && claims.exp * 1000 <= Date.now()) {
    return null;
  }
  return claims;
}

/**
 * Enforces mandatory password rotation for accounts authenticated with a temporary password.
 * Unauthenticated or invalid-signature requests pass through so route-level JWT guards emit 401.
 */
@Injectable()
export class CoreMustChangePasswordGuard implements CanActivate {
  constructor(@Optional() private readonly configService?: ConfigService) {}

  private resolveSecret(): string | null {
    return resolveRuntimeJwtSecret(this.configService);
  }

  private readVerifiedClaims(req: GuardRequest | undefined): Record<string, unknown> | null {
    const token = extractBearerToken(req?.headers?.authorization);
    if (!token) return null;
    const secret = this.resolveSecret();
    if (!secret) return null;
    return verifyAccessJwtClaims(token, secret);
  }

  private isReadOnlyImpersonationMutation(req: GuardRequest | undefined, claims: Record<string, unknown> | null): boolean {
    if (!claims || claims.impersonation !== true || claims.readOnly !== true) return false;
    const method = (req?.method ?? '').toUpperCase();
    return method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<GuardRequest>();
    const path = normalizeRequestPath(req);
    const claims = this.readVerifiedClaims(req);
    const isSafeLogoutOrHealth = (req?.method ?? '').toUpperCase() === 'OPTIONS' || /^\/health(?:\/|$)/i.test(path) || /^\/(?:api\/v1\/|api\/)?auth\/logout(?:\/|$)/i.test(path);
    if (!isSafeLogoutOrHealth && this.isReadOnlyImpersonationMutation(req, claims)) {
      const requestId = req?.requestId?.trim() || randomUUID();
      throw new ForbiddenException({
        success: false,
        message: 'Read-only impersonation session cannot perform mutating operations.',
        data: null,
        error: 'FORBIDDEN',
        errorCode: 'AUTH.IMPERSONATION_READ_ONLY',
        statusCode: HttpStatus.FORBIDDEN,
        requestId,
      });
    }
    if (isAllowlistedRoute(req?.method, path)) return true;
    if (req?.user?.mfaEnrollmentRequired === true || claims?.mfaEnrollmentRequired === true) {
      if (!isMfaEnrollmentAllowed(req?.method, path)) {
        const requestId = req?.requestId?.trim() || randomUUID();
        throw new ForbiddenException({
          success: false,
          message: 'Two-factor authentication setup is required before accessing this resource.',
          data: null,
          error: 'FORBIDDEN',
          errorCode: 'AUTH.MFA.ENROLLMENT_REQUIRED',
          statusCode: HttpStatus.FORBIDDEN,
          requestId,
        });
      }
    }
    if (req?.user?.mustChangePassword !== true && claims?.mustChangePassword !== true) return true;

    const requestId = req?.requestId?.trim() || randomUUID();
    throw new ForbiddenException({
      success: false,
      message: 'Password change required before accessing this resource.',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.PASSWORD_CHANGE_REQUIRED',
      statusCode: HttpStatus.FORBIDDEN,
      requestId,
    });
  }
}
