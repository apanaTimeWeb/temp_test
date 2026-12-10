// RESPONSIBILITY: Translates password recovery DB rows into domain models and response DTOs (Rule 89).
// FLOW: Repository -> PublicAuthPasswordRecoveryMapper -> Domain / ResponseDto

import { Injectable } from '@nestjs/common';

import type {
  PublicAuthPasswordRecoveryIdentityMatchDomain,
  PublicAuthPasswordRecoveryResultDomain,
} from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-domain/public-auth-password-recovery.domain.js';
import type { PublicAuthPasswordRecoveryResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-dto/public-auth-password-recovery-response.dto.js';

export interface PublicAuthPasswordRecoveryIdentityDbRow {
  readonly id: string;
  readonly channel: 'EMAIL' | 'PHONE';
}

@Injectable()
export class PublicAuthPasswordRecoveryMapper {
  toIdentityMatchDomain(row: PublicAuthPasswordRecoveryIdentityDbRow): PublicAuthPasswordRecoveryIdentityMatchDomain {
    return {
      userId: row.id,
      channel: row.channel,
    };
  }

  toResponseDto(domain: PublicAuthPasswordRecoveryResultDomain): PublicAuthPasswordRecoveryResponseDto {
    return {
      accepted: domain.accepted,
      idempotencyKey: domain.idempotencyKey,
    };
  }
}
