// RESPONSIBILITY: Read repository for password recovery user identity lookup (Rule 7, 39A).
// FLOW: Service -> PublicAuthPasswordRecoveryReadRepository -> Master PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  PublicAuthPasswordRecoveryMapper,
  type PublicAuthPasswordRecoveryIdentityDbRow,
} from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-mappers/public-auth-password-recovery.mapper.js';

import type { EntityManager } from 'typeorm';
import type { PublicAuthPasswordRecoveryIdentityMatchDomain } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-domain/public-auth-password-recovery.domain.js';
import type { RecoveryIdempotencyRecord } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-types/public-auth-password-recovery.types.js';

@Injectable()
export class PublicAuthPasswordRecoveryReadRepository {
  constructor(private readonly mapper: PublicAuthPasswordRecoveryMapper = new PublicAuthPasswordRecoveryMapper()) {}

  async findUserIdentityMatch(
    manager: EntityManager,
    normalizedEmail: string,
    normalizedPhone: string,
  ): Promise<PublicAuthPasswordRecoveryIdentityMatchDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id,
              CASE WHEN lower(btrim(email)) = $1 THEN 'EMAIL' ELSE 'PHONE' END AS channel
       FROM public.users
       WHERE deleted_at IS NULL
         AND (lower(btrim(email)) = $1 OR regexp_replace(btrim(COALESCE(phone, '')), '\\s+', '', 'g') = $2)
       LIMIT 1`,
      [normalizedEmail, normalizedPhone],
    )) as PublicAuthPasswordRecoveryIdentityDbRow[];

    return rows[0] ? this.mapper.toIdentityMatchDomain(rows[0]) : null;
  }

  /**
   * [Scope: MASTER_DB] Looks up an idempotency record for `POST:/auth/forgot-password`.
   */
  async findIdempotencyRecord(
    manager: EntityManager,
    idempotencyKey: string,
  ): Promise<RecoveryIdempotencyRecord | null> {
    const rows = (await manager.query(
      `SELECT idempotency_key::text AS idempotency_key,
              btrim(request_fingerprint) AS request_fingerprint,
              response_status,
              response_payload
       FROM public.idempotency_keys
       WHERE endpoint_key = 'POST:/auth/forgot-password'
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
