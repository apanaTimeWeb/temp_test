// RESPONSIBILITY: Verify platform access tokens using unified HS256 (matching SuperadminJwtAuthGuard & PublicAuthSignInService).
// FLOW: CorePlatformJwtGuard | CorePlatformRequestService -> CorePlatformAccessTokenService -> VerifiedPlatformIdentity
import { createHmac, timingSafeEqual } from 'node:crypto';

import { uuid } from '@/core/database/database-policy.js';

import type {
  VerifiedPlatformIdentity,
  VerifiedPlatformIdentityPort,
} from '@/core/authorization/services/core-platform-command-policy.service.js';

export interface JwtVerifyPort {
  verifyAsync(
    token: string,
    options: {
      publicKey: string;
      algorithms: ['RS256'];
      issuer: string;
      audience: string;
      clockTolerance: 0;
      ignoreExpiration: false;
      ignoreNotBefore: false;
    },
  ): Promise<unknown>;
}

export interface PlatformTokenConfig {
  readonly publicKey?: string;
  readonly jwtSecret?: string;
  readonly issuer: string;
  readonly audience: string;
  readonly maxLifetimeSeconds: number;
}

export class CorePlatformAccessTokenService implements VerifiedPlatformIdentityPort {
  private readonly jwtSecret: string | undefined;
  private readonly issuer: string;
  private readonly audience: string;

  constructor(_jwt: JwtVerifyPort, input: PlatformTokenConfig) {
    if (
      typeof input.issuer !== 'string' ||
      input.issuer.length === 0 ||
      input.issuer.length > 512 ||
      typeof input.audience !== 'string' ||
      input.audience.length === 0 ||
      input.audience.length > 256 ||
      !Number.isInteger(input.maxLifetimeSeconds) ||
      input.maxLifetimeSeconds < 60 ||
      input.maxLifetimeSeconds > 900
    ) {
      throw Error('AUTH.TOKEN.CONFIG_INVALID');
    }
    this.jwtSecret = input.jwtSecret?.trim() || undefined;
    this.issuer = input.issuer;
    this.audience = input.audience;
  }

  /**
   * @description Verifies an HS256 JWT using JWT_SECRET and extracts canonical actorId, sessionId, and expiresAtMs.
   * @throws Error('AUTH.TOKEN.INVALID') if signature, algorithm, timestamps, or UUID claims are invalid.
   */
  async verifyAccessToken(token: string): Promise<VerifiedPlatformIdentity> {
    const secret = this.jwtSecret || process.env.JWT_SECRET?.trim();
    if (!secret) throw Error('AUTH.TOKEN.INVALID');

    const parts = token.split('.');
    if (parts.length !== 3) throw Error('AUTH.TOKEN.INVALID');
    const [headerB64, payloadB64, sigB64] = parts;

    let header: { alg?: unknown };
    try {
      header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as { alg?: unknown };
    } catch {
      throw Error('AUTH.TOKEN.INVALID');
    }
    if (header.alg !== 'HS256') throw Error('AUTH.TOKEN.INVALID');

    const expected = createHmac('sha256', secret).update(`${headerB64}.${payloadB64}`).digest('base64url');
    const a = Buffer.from(sigB64);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw Error('AUTH.TOKEN.INVALID');

    let claims: unknown;
    try {
      claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    } catch {
      throw Error('AUTH.TOKEN.INVALID');
    }

    const own = (k: string): unknown =>
      claims && typeof claims === 'object' ? Object.getOwnPropertyDescriptor(claims, k)?.value : undefined;

    const tokenType = own('tokenType');
    if (tokenType !== undefined && tokenType !== 'access') {
      throw Error('AUTH.TOKEN.INVALID');
    }
    const tokenUse = own('token_use');
    if (tokenUse !== undefined && tokenUse !== 'access') {
      throw Error('AUTH.TOKEN.INVALID');
    }
    const iss = own('iss');
    if (iss !== undefined && iss !== this.issuer) {
      throw Error('AUTH.TOKEN.INVALID');
    }
    const aud = own('aud');
    if (aud !== undefined && aud !== this.audience && !(Array.isArray(aud) && aud.includes(this.audience))) {
      throw Error('AUTH.TOKEN.INVALID');
    }
    const actorId = own('sub') ?? own('actorId');
    const sessionId = own('sid') ?? own('sessionId');
    const iat = own('iat');
    const nbf = own('nbf');
    const exp = own('exp');
    const now = Math.floor(Date.now() / 1000);

    if (
      !uuid(actorId) ||
      !uuid(sessionId) ||
      typeof exp !== 'number' ||
      !Number.isSafeInteger(exp) ||
      exp <= now ||
      (nbf !== undefined && (typeof nbf !== 'number' || !Number.isSafeInteger(nbf) || nbf > now)) ||
      (iat !== undefined && (typeof iat !== 'number' || !Number.isSafeInteger(iat) || iat > now || iat < 0 || exp <= iat))
    ) {
      throw Error('AUTH.TOKEN.INVALID');
    }

    return Object.freeze({
      actorId: actorId.toLowerCase(),
      sessionId: sessionId.toLowerCase(),
      expiresAtMs: exp * 1000,
    });
  }
}
