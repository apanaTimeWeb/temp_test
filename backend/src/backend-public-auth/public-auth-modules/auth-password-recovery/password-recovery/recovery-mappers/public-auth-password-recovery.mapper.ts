// RESPONSIBILITY: Translates password recovery DB rows into domain models and response DTOs (Rule 80, Rule 89).
// FLOW: Repository -> PublicAuthPasswordRecoveryMapper -> Domain / ResponseDto

import { Injectable } from '@nestjs/common';

import type {
  PublicAuthPasswordRecoveryIdentityMatchDomain,
  PublicAuthPasswordRecoveryResultDomain,
} from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-domain/public-auth-password-recovery.domain.js';
import type { PublicAuthPasswordRecoveryResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-dto/public-auth-password-recovery-response.dto.js';

/** Raw PostgreSQL row shape returned from `public.users` identity lookup. */
export interface PublicAuthPasswordRecoveryIdentityDbRow {
  readonly id: string;
  readonly channel: 'EMAIL' | 'PHONE';
}

/** Pure stateless mapper isolating SQL rows from domain and API DTO shapes. */
@Injectable()
export class PublicAuthPasswordRecoveryMapper {
  /**
   * Maps a raw user match row into `PublicAuthPasswordRecoveryIdentityMatchDomain`.
   * @param row Parameterized SQL match row containing user UUID and derived channel.
   */
  toIdentityMatchDomain(row: PublicAuthPasswordRecoveryIdentityDbRow): PublicAuthPasswordRecoveryIdentityMatchDomain {
    return {
      userId: row.id,
      channel: row.channel,
    };
  }

  /**
   * Maps the enumeration-safe workflow result into the public response DTO.
   * @param domain Pure domain result (`accepted: true`).
   */
  toResponseDto(domain: PublicAuthPasswordRecoveryResultDomain): PublicAuthPasswordRecoveryResponseDto {
    return {
      accepted: domain.accepted,
      idempotencyKey: domain.idempotencyKey,
    };
  }
}
