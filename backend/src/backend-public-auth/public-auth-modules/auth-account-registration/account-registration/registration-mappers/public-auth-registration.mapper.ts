// RESPONSIBILITY: Translates raw master DB registration rows into domain models and response DTOs (Rule 89).
// FLOW: Repository -> PublicAuthRegistrationMapper -> Domain / ResponseDto

import { Injectable } from '@nestjs/common';

import type { PublicAuthRegistrationStatus } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';
import type { PublicAuthRegistrationDomain } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-domain/public-auth-registration.domain.js';
import type { PublicAuthRegistrationResponseDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-registration-response.dto.js';

export interface PublicAuthRegistrationDbRow {
  readonly id: string;
  readonly user_id: string;
  readonly owner_name: string;
  readonly library_name: string;
  readonly email: string;
  readonly phone: string;
  readonly status: `${PublicAuthRegistrationStatus}`;
  readonly idempotency_key: string;
  readonly created_at: Date | string;
}

@Injectable()
export class PublicAuthRegistrationMapper {
  toDomain(row: PublicAuthRegistrationDbRow): PublicAuthRegistrationDomain {
    return {
      registrationId: row.id,
      userId: row.user_id,
      ownerName: row.owner_name,
      libraryName: row.library_name,
      email: row.email,
      phone: row.phone,
      status: row.status,
      idempotencyKey: row.idempotency_key,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }

  toResponseDto(domain: PublicAuthRegistrationDomain): PublicAuthRegistrationResponseDto {
    return { ...domain };
  }
}
