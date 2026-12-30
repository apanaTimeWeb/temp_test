// RESPONSIBILITY: Translates raw master DB user rows into domain models and response DTOs (Rule 89).
// FLOW: PublicAuthSignInReadRepository -> PublicAuthSignInMapper -> PublicAuthSignInDomain / ResponseDto

import { Injectable } from '@nestjs/common';

import type { PublicAuthSignInSessionDomain, PublicAuthSignInUserDomain } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in.domain.js';
import type { PublicAuthSignInResponseDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-response.dto.js';

export interface PublicAuthSignInUserDbRow {
  readonly id: string;
  readonly email: string;
  readonly display_name: string;
  readonly password_hash: string | null;
  readonly status: string;
  readonly is_temporary_password?: boolean;
  readonly mfa_enabled?: boolean;
  readonly mfa_secret_encrypted?: string | null;
  readonly mfa_recovery_codes_hashes?: readonly string[] | string | null;
}

/**
 * Pure mapper translating persistence rows to domain models and API response DTOs.
 */
@Injectable()
export class PublicAuthSignInMapper {
  /**
   * Maps a raw `public.users` row into a pure `PublicAuthSignInUserDomain` model.
   */
  toDomain(row: PublicAuthSignInUserDbRow): PublicAuthSignInUserDomain {
    let recoveryHashes: readonly string[] = [];
    if (Array.isArray(row.mfa_recovery_codes_hashes)) {
      recoveryHashes = row.mfa_recovery_codes_hashes.map((v) => String(v));
    } else if (typeof row.mfa_recovery_codes_hashes === 'string') {
      try {
        const parsed: unknown = JSON.parse(row.mfa_recovery_codes_hashes);
        if (Array.isArray(parsed)) recoveryHashes = parsed.map((v) => String(v));
      } catch {
        recoveryHashes = [];
      }
    }
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      passwordHash: row.password_hash,
      status: row.status,
      isTemporaryPassword: Boolean(row.is_temporary_password),
      ...(row.mfa_enabled ? { mfaEnabled: true } : {}),
      ...(row.mfa_secret_encrypted ? { mfaSecretEncrypted: row.mfa_secret_encrypted } : {}),
      ...(recoveryHashes.length > 0 ? { mfaRecoveryCodesHashes: recoveryHashes } : {}),
    };
  }

  /**
   * Maps a pure `PublicAuthSignInSessionDomain` model into a `PublicAuthSignInResponseDto`.
   */
  toResponseDto(domain: PublicAuthSignInSessionDomain): PublicAuthSignInResponseDto {
    return {
      sessionId: domain.sessionId,
      accessToken: domain.accessToken,
      refreshToken: domain.refreshToken,
      userId: domain.userId,
      email: domain.email,
      displayName: domain.displayName,
      role: domain.role,
      expiresAt: domain.expiresAt,
      refreshExpiresAt: domain.refreshExpiresAt,
      idempotencyKey: domain.idempotencyKey,
      mustChangePassword: Boolean(domain.mustChangePassword),
      ...(domain.mfaEnrollmentRequired ? { mfaEnrollmentRequired: true } : {}),
      ...(domain.timezone ? { timezone: domain.timezone } : {}),
      ...(domain.libraryName ? { libraryName: domain.libraryName } : {}),
      ...(domain.branchName ? { branchName: domain.branchName } : {}),
      ...(domain.mfaRequired ? { mfaRequired: true } : {}),
      ...(domain.mfaChallengeToken ? { mfaChallengeToken: domain.mfaChallengeToken } : {}),
    };
  }
}
