// RESPONSIBILITY: Builds paired access + rotation-tracked refresh session tokens (Rule 52).
// FLOW: PublicAuthSignInService / SessionRefreshService -> issueSessionTokenPair -> token helper

import { randomBytes } from 'node:crypto';

import {
  hashSessionSecret,
  signAccessJwt,
  signRefreshJwt,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-token.helper.js';

import type { PublicAuthRole } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import type { SignInRuntimeConfig } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-runtime.helper.js';
import type { PublicAuthSignInSessionDomain } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in.domain.js';

export interface IssueSessionTokenPairInput {
  readonly userId: string;
  readonly sessionId: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: PublicAuthRole;
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly idempotencyKey: string | null;
  readonly mustChangePassword: boolean;
  readonly mfaEnrollmentRequired?: boolean;
  readonly timezone?: string;
  readonly libraryName?: string;
  readonly branchName?: string;
}

/** Issues a paired short-lived access token + rotation-tracked refresh token domain record. */
export function issueSessionTokenPair(
  input: IssueSessionTokenPairInput,
  runtimeConfig: SignInRuntimeConfig,
): {
  sessionDomain: PublicAuthSignInSessionDomain;
  sessionTokenHash: string;
  refreshExpiresAt: string;
} {
  const jti = randomBytes(32).toString('hex');
  const sessionTokenHash = hashSessionSecret(jti);
  const nowMs = Date.now();
  const accessExpiresAt = new Date(nowMs + runtimeConfig.accessTtlMinutes * 60_000).toISOString();
  const refreshExpiresAt = new Date(nowMs + runtimeConfig.refreshTtlDays * 86_400_000).toISOString();

  const accessToken = signAccessJwt(
    {
      sub: input.userId,
      sid: input.sessionId,
      email: input.email,
      role: input.role,
      ttlMinutes: runtimeConfig.accessTtlMinutes,
      libraryId: input.libraryId,
      branchId: input.branchId,
      mustChangePassword: input.mustChangePassword,
      ...(input.mfaEnrollmentRequired ? { mfaEnrollmentRequired: true } : {}),
    },
    runtimeConfig.jwtSecret,
  );
  const refreshToken = signRefreshJwt(
    {
      sub: input.userId,
      sid: input.sessionId,
      jti,
      role: input.role,
      ttlDays: runtimeConfig.refreshTtlDays,
      libraryId: input.libraryId,
      branchId: input.branchId,
    },
    runtimeConfig.jwtSecret,
  );

  return {
    sessionDomain: {
      sessionId: input.sessionId,
      accessToken,
      refreshToken,
      userId: input.userId,
      email: input.email,
      displayName: input.displayName,
      role: input.role,
      expiresAt: accessExpiresAt,
      refreshExpiresAt,
      idempotencyKey: input.idempotencyKey,
      mustChangePassword: input.mustChangePassword,
      ...(input.mfaEnrollmentRequired ? { mfaEnrollmentRequired: true } : {}),
      ...(input.timezone ? { timezone: input.timezone } : {}),
      ...(input.libraryName ? { libraryName: input.libraryName } : {}),
      ...(input.branchName ? { branchName: input.branchName } : {}),
    },
    sessionTokenHash,
    refreshExpiresAt,
  };
}
