// RESPONSIBILITY: Translates raw master DB registration rows into domain models and response DTOs (Rule 80, Rule 89).
// FLOW: Repository -> PublicAuthRegistrationMapper -> Domain / ResponseDto

import { Injectable } from '@nestjs/common';

import type { PublicAuthRegistrationStatus } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';
import type { PublicAuthRegistrationDomain } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-domain/public-auth-registration.domain.js';
import type { PublicAuthRegistrationResponseDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-registration-response.dto.js';

/** Raw PostgreSQL row shape returned from `public.public_auth_registrations`. */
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

/** Pure stateless mapper isolating ORM/SQL snake_case columns from domain and API DTO shapes. */
@Injectable()
export class PublicAuthRegistrationMapper {
  /**
   * Maps a raw `public_auth_registrations` row into `PublicAuthRegistrationDomain`.
   * @param row Raw parameterized query result row.
   * @returns Pure domain model with ISO-8601 UTC `createdAt`.
   */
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

  /**
   * Maps a domain registration object into the public API response DTO.
   * @param domain Pure domain model from repository layer.
   * @returns Cloned response DTO safe for serialization.
   */
  toResponseDto(domain: PublicAuthRegistrationDomain): PublicAuthRegistrationResponseDto {
    return {
      registrationId: domain.registrationId,
      userId: domain.userId,
      ownerName: domain.ownerName,
      libraryName: domain.libraryName,
      email: domain.email,
      phone: domain.phone,
      status: domain.status,
      idempotencyKey: domain.idempotencyKey,
      createdAt: domain.createdAt,
    };
  }
}
