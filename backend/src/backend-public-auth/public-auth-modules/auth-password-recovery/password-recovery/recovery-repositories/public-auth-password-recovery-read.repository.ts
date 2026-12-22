// RESPONSIBILITY: Read repository for password recovery user identity and idempotency lookup (Rule 7, Rule 39A, Rule 80).
// FLOW: PublicAuthPasswordRecoveryService -> PublicAuthPasswordRecoveryReadRepository -> Master PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  PublicAuthPasswordRecoveryMapper,
  type PublicAuthPasswordRecoveryIdentityDbRow,
} from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-mappers/public-auth-password-recovery.mapper.js';

import type { EntityManager } from 'typeorm';
import type { PublicAuthPasswordRecoveryIdentityMatchDomain } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-domain/public-auth-password-recovery.domain.js';
import type { RecoveryIdempotencyRecord } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-types/public-auth-password-recovery.types.js';

/**
 * [Scope: MASTER_DB] Parameterized read queries supporting password recovery requests.
 */
@Injectable()
export class PublicAuthPasswordRecoveryReadRepository {
  constructor(private readonly mapper: PublicAuthPasswordRecoveryMapper = new PublicAuthPasswordRecoveryMapper()) {}

  /**
   * Matches an active non-deleted `public.users` account by normalized email or non-empty normalized phone.
   * Guards `$2 <> ''` so NULL/blank phone values never produce spurious matches.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param normalizedEmail Lowercase trimmed email candidate.
   * @param normalizedPhone Whitespace-stripped phone candidate.
   * @returns Matched `{ userId, channel }` domain object or `null`.
   */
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
         AND (
           ($1 <> '' AND lower(btrim(email)) = $1)
           OR ($2 <> '' AND regexp_replace(btrim(COALESCE(phone, '')), '\\s+', '', 'g') = $2)
         )
       LIMIT 1`,
      [normalizedEmail, normalizedPhone],
    )) as PublicAuthPasswordRecoveryIdentityDbRow[];

    return rows[0] ? this.mapper.toIdentityMatchDomain(rows[0]) : null;
  }

  /**
   * Looks up an unexpired durable idempotency record bound to `POST:/auth/forgot-password`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param idempotencyKey Client-supplied UUIDv4 idempotency key.
   * @returns Cached idempotency record or `null`.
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
       WHERE tenant_scope_key = 'MASTER'
         AND endpoint_key = 'POST:/auth/forgot-password'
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
