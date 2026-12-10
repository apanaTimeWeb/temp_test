// RESPONSIBILITY: Read repository for identity-bound password reset OTP lookup & idempotency (Rule 7, 39A).
// FLOW: Service -> PublicAuthPasswordResetReadRepository -> Master PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  PublicAuthPasswordResetMapper,
  type PublicAuthPasswordResetOtpDbRow,
} from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-mappers/public-auth-password-reset.mapper.js';

import type { EntityManager } from 'typeorm';
import type { PublicAuthPasswordResetOtpDomain } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-domain/public-auth-password-reset.domain.js';
import type { ResetIdempotencyRecord } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-types/public-auth-password-reset.types.js';

@Injectable()
export class PublicAuthPasswordResetReadRepository {
  constructor(private readonly mapper: PublicAuthPasswordResetMapper = new PublicAuthPasswordResetMapper()) {}

  /**
   * [Scope: MASTER_DB] Finds active user ID by normalized email or phone.
   */
  async findUserIdByIdentity(
    manager: EntityManager,
    normalizedEmail: string,
    normalizedPhone: string,
  ): Promise<string | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id
       FROM public.users
       WHERE deleted_at IS NULL
         AND (lower(btrim(email)) = $1 OR regexp_replace(btrim(COALESCE(phone, '')), '\\s+', '', 'g') = $2)
       LIMIT 1`,
      [normalizedEmail, normalizedPhone],
    )) as Array<{ id: string }>;
    return rows[0]?.id ?? null;
  }

  /**
   * [Scope: MASTER_DB] Finds active unconsumed OTP scoped to userId (when provided) and OTP digest.
   */
  async findActiveOtpByDigest(
    manager: EntityManager,
    digest: string,
    userId?: string,
  ): Promise<PublicAuthPasswordResetOtpDomain | null> {
    const rows = (await manager.query(
      userId
        ? `SELECT id::text AS id, user_id::text AS user_id, attempt_count, max_attempts
           FROM public.password_reset_otps
           WHERE user_id = $2::uuid
             AND otp_digest = $1
             AND consumed_at IS NULL
             AND revoked_at IS NULL
             AND expires_at > clock_timestamp()
           LIMIT 1
           FOR UPDATE`
        : `SELECT id::text AS id, user_id::text AS user_id, attempt_count, max_attempts
           FROM public.password_reset_otps
           WHERE otp_digest = $1
             AND consumed_at IS NULL
             AND revoked_at IS NULL
             AND expires_at > clock_timestamp()
           LIMIT 1
           FOR UPDATE`,
      userId ? [digest, userId] : [digest],
    )) as PublicAuthPasswordResetOtpDbRow[];

    return rows[0] ? this.mapper.toOtpDomain(rows[0]) : null;
  }

  /**
   * [Scope: MASTER_DB] Looks up an idempotency record for `POST:/auth/reset-password`.
   */
  async findIdempotencyRecord(
    manager: EntityManager,
    idempotencyKey: string,
  ): Promise<ResetIdempotencyRecord | null> {
    const rows = (await manager.query(
      `SELECT idempotency_key::text AS idempotency_key,
              btrim(request_fingerprint) AS request_fingerprint,
              response_status,
              response_payload
       FROM public.idempotency_keys
       WHERE endpoint_key = 'POST:/auth/reset-password'
         AND idempotency_key = $1::uuid
         AND (expires_at IS NULL OR expires_at > clock_timestamp())
       LIMIT 1`,
      [idempotencyKey],
    )) as Array<{
      idempotency_key: string;
      request_fingerprint: string;
      response_status: number | null;
      response_payload: unknown;
    }>;

    const row = rows[0];
    if (!row) return null;
    return {
      idempotencyKey: row.idempotency_key,
      requestFingerprint: row.request_fingerprint,
      responseStatus: row.response_status,
      responsePayload: row.response_payload,
    };
  }
}
