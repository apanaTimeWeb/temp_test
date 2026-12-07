// RESPONSIBILITY: Pure domain models for public auth sign-in (zero ORM imports per Rule 89).
// FLOW: PublicAuthSignInMapper -> PublicAuthSignInDomain -> PublicAuthSignInService
import type { PublicAuthRole } from '../sign-in-constants/public-auth-sign-in.constants.ts';

/**
 * Pure domain representation of an authenticated user candidate from master identity storage.
 */
export interface PublicAuthSignInUserDomain {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly passwordHash: string | null;
  readonly status: string;
}

/**
 * Pure domain representation of a newly established user session.
 */
export interface PublicAuthSignInSessionDomain {
  readonly sessionId: string;
  readonly accessToken: string;
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: PublicAuthRole;
  readonly expiresAt: string;
  readonly idempotencyKey: string | null;
}
