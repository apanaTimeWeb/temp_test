// RESPONSIBILITY: Translates password reset OTP rows into domain models and response DTOs (Rule 89).
// FLOW: Repository -> PublicAuthPasswordResetMapper -> Domain / ResponseDto

import { Injectable } from '@nestjs/common';

import type {
  PublicAuthPasswordResetOtpDomain,
  PublicAuthPasswordResetResultDomain,
} from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-domain/public-auth-password-reset.domain.js';
import type { PublicAuthPasswordResetResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-dto/public-auth-password-reset-response.dto.js';

export interface PublicAuthPasswordResetOtpDbRow {
  readonly id: string;
  readonly user_id: string;
  readonly attempt_count: number;
  readonly max_attempts: number;
}

@Injectable()
export class PublicAuthPasswordResetMapper {
  toOtpDomain(row: PublicAuthPasswordResetOtpDbRow): PublicAuthPasswordResetOtpDomain {
    return {
      id: row.id,
      userId: row.user_id,
      attemptCount: row.attempt_count,
      maxAttempts: row.max_attempts,
    };
  }

  toResponseDto(domain: PublicAuthPasswordResetResultDomain): PublicAuthPasswordResetResponseDto {
    return {
      userId: domain.userId,
      sessionsRevoked: domain.sessionsRevoked,
      idempotencyKey: domain.idempotencyKey,
    };
  }
}
