// RESPONSIBILITY: Pure domain models for public auth sign-in (zero ORM imports per Rule 89).
// FLOW: PublicAuthSignInMapper -> PublicAuthSignInDomain -> PublicAuthSignInService

import type { PublicAuthRole } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';

/**
 * Pure domain representation of an authenticated user candidate from master identity storage.
 */
export interface PublicAuthSignInUserDomain {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly passwordHash: string | null;
  readonly status: string;
  readonly isTemporaryPassword?: boolean;
  readonly mfaEnabled?: boolean;
  readonly mfaSecretEncrypted?: string | null;
  readonly mfaRecoveryCodesHashes?: readonly string[];
}

/**
 * Pure domain representation of a newly established user session.
 */
export interface PublicAuthSignInSessionDomain {
  readonly sessionId: string;
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: PublicAuthRole;
  readonly expiresAt: string;
  readonly refreshExpiresAt: string;
  readonly idempotencyKey: string | null;
  readonly mustChangePassword?: boolean;
  readonly mfaEnrollmentRequired?: boolean;
  readonly timezone?: string;
  readonly libraryName?: string;
  readonly branchName?: string;
  readonly mfaRequired?: boolean;
  readonly mfaChallengeToken?: string;
}
