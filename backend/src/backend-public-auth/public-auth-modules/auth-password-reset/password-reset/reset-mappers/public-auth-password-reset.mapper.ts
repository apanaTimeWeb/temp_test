// RESPONSIBILITY: Translates password reset OTP rows into domain models and response DTOs (Rule 80, Rule 89).
// FLOW: Repository -> PublicAuthPasswordResetMapper -> Domain / ResponseDto

import { Injectable } from '@nestjs/common';

import type {
  PublicAuthPasswordResetOtpDomain,
  PublicAuthPasswordResetResultDomain,
} from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-domain/public-auth-password-reset.domain.js';
import type { PublicAuthPasswordResetResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-dto/public-auth-password-reset-response.dto.js';

/** Raw PostgreSQL row shape returned from `public.password_reset_otps`. */
export interface PublicAuthPasswordResetOtpDbRow {
  readonly id: string;
  readonly user_id: string;
  readonly attempt_count: number;
  readonly max_attempts: number;
}

/** Pure stateless mapper isolating SQL rows from domain and API DTO shapes. */
@Injectable()
export class PublicAuthPasswordResetMapper {
  /**
   * Maps a raw OTP row into `PublicAuthPasswordResetOtpDomain`.
   * @param row Parameterized query row from `public.password_reset_otps`.
   */
  toOtpDomain(row: PublicAuthPasswordResetOtpDbRow): PublicAuthPasswordResetOtpDomain {
    return {
      id: row.id,
      userId: row.user_id,
      attemptCount: row.attempt_count,
      maxAttempts: row.max_attempts,
    };
  }

  /**
   * Maps a password reset domain result into the public response DTO.
   * @param domain Pure domain result containing `userId`, `sessionsRevoked`, and `idempotencyKey`.
   */
  toResponseDto(domain: PublicAuthPasswordResetResultDomain): PublicAuthPasswordResetResponseDto {
    return {
      userId: domain.userId,
      sessionsRevoked: domain.sessionsRevoked,
      idempotencyKey: domain.idempotencyKey,
    };
  }
}
