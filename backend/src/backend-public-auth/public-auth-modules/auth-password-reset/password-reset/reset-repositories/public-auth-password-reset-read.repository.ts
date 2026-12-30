// RESPONSIBILITY: Read repository for identity-bound password reset OTP lookup & idempotency (Rule 7, Rule 29, Rule 39A, Rule 80).
// FLOW: PublicAuthPasswordResetService -> PublicAuthPasswordResetReadRepository -> Master PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  PublicAuthPasswordResetMapper,
  type PublicAuthPasswordResetOtpDbRow,
} from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-mappers/public-auth-password-reset.mapper.js';

import type { EntityManager } from 'typeorm';
import type { PublicAuthPasswordResetOtpDomain } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-domain/public-auth-password-reset.domain.js';
import type { ResetIdempotencyRecord } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-types/public-auth-password-reset.types.js';

/**
 * [Scope: MASTER_DB] Parameterized read queries supporting password reset verification and idempotency.
 */
@Injectable()
export class PublicAuthPasswordResetReadRepository {
  constructor(private readonly mapper: PublicAuthPasswordResetMapper = new PublicAuthPasswordResetMapper()) {}

  /**
   * Finds an active non-deleted `public.users` UUID by normalized email or non-empty normalized phone.
   * Guards non-empty params so NULL/blank phone values never match spuriously.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param normalizedEmail Lowercase trimmed email candidate (or `''`).
   * @param normalizedPhone Whitespace-stripped phone candidate (or `''`).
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
         AND (
           ($1 <> '' AND lower(btrim(email)) = $1)
           OR ($2 <> '' AND regexp_replace(btrim(COALESCE(phone, '')), '\\s+', '', 'g') = $2)
         )
       LIMIT 1`,
      [normalizedEmail, normalizedPhone],
    )) as Array<{ id: string }>;
    return rows[0]?.id ?? null;
  }

  /**
   * Locks and fetches an active non-deleted, unconsumed, unrevoked, unexpired OTP bound strictly to `userId`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param digest SHA-256 hex digest of the 6-digit OTP.
   * @param userId Mandatory matched account UUID restricting lookup to that owner.
   */
  async findActiveOtpByDigest(
    manager: EntityManager,
    digest: string,
    userId: string,
  ): Promise<PublicAuthPasswordResetOtpDomain | null> {
    if (!userId) return null;
    const rows = (await manager.query(
      `SELECT id::text AS id, user_id::text AS user_id, attempt_count, max_attempts
       FROM public.password_reset_otps
       WHERE user_id = $2::uuid
         AND otp_digest = $1
         AND consumed_at IS NULL
         AND revoked_at IS NULL
         AND deleted_at IS NULL
         AND expires_at > clock_timestamp()
       LIMIT 1
       FOR UPDATE`,
      [digest, userId],
    )) as PublicAuthPasswordResetOtpDbRow[];

    return rows[0] ? this.mapper.toOtpDomain(rows[0]) : null;
  }

  /**
   * Looks up an unexpired durable idempotency record bound to `POST:/auth/reset-password`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param idempotencyKey Client-supplied UUIDv4 idempotency key.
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
       WHERE tenant_scope_key = 'MASTER'
         AND endpoint_key = 'POST:/auth/reset-password'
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

  /** Reads authoritative platform password policy (`superadmin_security_password_policy_records`); fail-open (`null`) on PG 42P01 or empty. */
  async findPlatformPasswordPolicy(
    manager: EntityManager,
  ): Promise<{ minLength: number; requireUpper: boolean; requireLowercase: boolean; requireSymbol: boolean; requireNumbers: boolean | null; preventHistoryCount: number } | null> {
    try {
      const rows = (await manager.query(
        `SELECT length, upper, symbol, require_numbers, require_lowercase, prevent_history_count
         FROM public.superadmin_security_password_policy_records
         WHERE policy_key = 'default' AND deleted_at IS NULL
         LIMIT 1`,
      )) as Array<{ length: number; upper: boolean; symbol: boolean; require_numbers: boolean | null; require_lowercase: boolean | null; prevent_history_count: number | null }>;
      const row = rows[0];
      if (!row) return null;
      return {
        minLength: Math.max(8, Number(row.length) || 8),
        requireUpper: Boolean(row.upper),
        requireLowercase: row.require_lowercase !== false,
        requireSymbol: Boolean(row.symbol),
        requireNumbers: row.require_numbers ?? null,
        preventHistoryCount: Math.max(0, Number(row.prevent_history_count) || 0),
      };
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
      if (code === '42P01') return null;
      throw err;
    }
  }

  /** Reads the user's current `password_hash` for reuse validation and history tracking. */
  async findCurrentPasswordHash(manager: EntityManager, userId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT password_hash FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [userId],
    )) as Array<{ password_hash?: string | null }>;
    return rows[0]?.password_hash ?? '';
  }

  /** Reads recent password hashes from `public.user_password_history` (most recent first); returns `[]` on PG 42P01. */
  async findRecentPasswordHashes(manager: EntityManager, userId: string, limit: number): Promise<string[]> {
    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 25);
    try {
      const rows = (await manager.query(
        `SELECT password_hash FROM public.user_password_history WHERE user_id = $1::uuid ORDER BY created_at DESC LIMIT $2`,
        [userId, safeLimit],
      )) as Array<{ password_hash?: string | null }>;
      return rows.map((r) => String(r.password_hash ?? '')).filter(Boolean);
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
      if (code === '42P01') return [];
      throw err;
    }
  }
}
