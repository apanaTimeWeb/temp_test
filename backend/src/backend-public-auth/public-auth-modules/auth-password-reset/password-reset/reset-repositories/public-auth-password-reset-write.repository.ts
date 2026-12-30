// RESPONSIBILITY: Write repository for atomic OTP consumption, attempt tracking, password update, locks, and session revocation (Rule 7, 29, 41, 97, 99).
// FLOW: PublicAuthPasswordResetService -> PublicAuthPasswordResetWriteRepository -> Master PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  InsertResetAuditInput,
  ResetOutboxEventInput,
  SaveResetIdempotencyInput,
} from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-types/public-auth-password-reset.types.js';

function extractReturningRows<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  if (raw.length === 2 && Array.isArray(raw[0]) && typeof raw[1] === 'number') {
    return raw[0] as T[];
  }
  return raw as T[];
}

/**
 * [Scope: MASTER_DB] Parameterized transactional writes and 64-bit advisory locks for password reset.
 */
@Injectable()
export class PublicAuthPasswordResetWriteRepository {
  /**
   * Bounds query execution time inside the current transaction using `SET LOCAL statement_timeout` (Rule 97).
   */
  async setTransactionStatementTimeout(manager: EntityManager, timeoutMs: number): Promise<void> {
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 60_000) {
      throw new InternalServerErrorException('RESET_TIMEOUT_CONFIG_INVALID');
    }
    await manager.query(`SET LOCAL statement_timeout = ${timeoutMs}`);
  }

  /**
   * Acquires 64-bit transaction-scoped advisory locks in sorted order to serialize credential mutations (Rule 41).
   */
  async acquireAdvisoryLocks(manager: EntityManager, lockKeys: readonly string[]): Promise<void> {
    const ordered = [...new Set(lockKeys)].sort((a, b) => a.localeCompare(b));
    for (const lockKey of ordered) {
      await manager.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [lockKey]);
    }
  }

  /**
   * Increments failed attempt count on the latest active non-deleted OTP for an account (Rule 29).
   */
  async incrementFailedOtpAttempts(manager: EntityManager, userId: string): Promise<void> {
    await manager.query(
      `UPDATE public.password_reset_otps
       SET attempt_count = attempt_count + 1, updated_at = CURRENT_TIMESTAMP
       WHERE id = (
         SELECT id FROM public.password_reset_otps
         WHERE user_id = $1::uuid
           AND consumed_at IS NULL
           AND revoked_at IS NULL
           AND deleted_at IS NULL
           AND attempt_count < max_attempts
         ORDER BY created_at DESC
         LIMIT 1
       )`,
      [userId],
    );
  }

  /**
   * Atomically consumes an OTP while verifying unconsumed, unrevoked, non-deleted, unexpired, and attempt bounds.
   */
  async consumeOtp(manager: EntityManager, otpId: string): Promise<boolean> {
    const consumed = extractReturningRows<{ id: string }>(await manager.query(
      `UPDATE public.password_reset_otps
       SET consumed_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE id = $1::uuid
         AND consumed_at IS NULL
         AND revoked_at IS NULL
         AND deleted_at IS NULL
         AND attempt_count < max_attempts
         AND expires_at > clock_timestamp()
       RETURNING id::text AS id`,
      [otpId],
    ));
    return Boolean(consumed[0]);
  }

  /**
   * Updates `public.users.password_hash` and increments `revision` only for a live user row.
   */
  async updateUserPassword(manager: EntityManager, userId: string, newPasswordHash: string): Promise<boolean> {
    const updated = extractReturningRows<{ id: string }>(await manager.query(
      `UPDATE public.users
       SET password_hash = $2, is_temporary_password = false, password_changed_at = clock_timestamp(), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1::uuid AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [userId, newPasswordHash],
    ));
    return Boolean(updated[0]);
  }

  /** Stores a previous password hash in `public.user_password_history` and prunes older rows (best-effort if 42P01). */
  async recordPasswordHistory(manager: EntityManager, userId: string, previousHash: string, keepCount: number): Promise<void> {
    if (!previousHash) return;
    const safeKeep = Math.min(Math.max(keepCount, 10), 25);
    try {
      await manager.query(
        `INSERT INTO public.user_password_history (id, user_id, password_hash) VALUES ($1::uuid, $2::uuid, $3)`,
        [randomUUID(), userId, previousHash],
      );
      await manager.query(
        `DELETE FROM public.user_password_history
          WHERE user_id = $1::uuid AND id NOT IN (
            SELECT id FROM public.user_password_history WHERE user_id = $1::uuid ORDER BY created_at DESC LIMIT $2
          )`,
        [userId, safeKeep],
      );
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
      if (code !== '42P01') throw err;
    }
  }

  /**
   * Revokes all active non-deleted sessions for the user (`Rule 52`).
   */
  async revokeAllActiveSessions(manager: EntityManager, userId: string): Promise<void> {
    await manager.query(
      `UPDATE public.user_sessions
       SET revoked_at = clock_timestamp(), status = 'REVOKED', revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1::uuid AND revoked_at IS NULL AND deleted_at IS NULL`,
      [userId],
    );
  }

  /**
   * Appends a durable reset/session-revocation event to `public.outbox_events` (Rule 8 A.1).
   */
  async insertOutboxEvent(manager: EntityManager, input: ResetOutboxEventInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, clock_timestamp(), 0, 'PENDING', clock_timestamp(), clock_timestamp())`,
      [randomUUID(), randomUUID(), input.eventType, input.aggregateId, JSON.stringify(input.payload)],
    );
  }

  /**
   * Saves a durable payload-bound idempotency record for `POST:/auth/reset-password` (Rule 103).
   */
  async saveIdempotencyRecord(manager: EntityManager, input: SaveResetIdempotencyInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.idempotency_keys
        (id, actor_id, tenant_scope_key, endpoint_key, idempotency_key, request_fingerprint, status, response_status, response_payload, expires_at, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, 'MASTER', 'POST:/auth/reset-password', $3::uuid, $4, 'COMPLETED', $5, $6::jsonb, clock_timestamp() + interval '24 hours', clock_timestamp(), clock_timestamp())`,
      [
        randomUUID(),
        input.actorId,
        input.idempotencyKey,
        input.requestFingerprint,
        input.responseStatus,
        JSON.stringify(input.responsePayload),
      ],
    );
  }

  /**
   * Appends a PII-safe immutable audit record into `public.audit_logs` linked by `requestId` (Rule 30).
   */
  async insertAuditLog(manager: EntityManager, input: InsertResetAuditInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, detail, new_value, created_at)
       VALUES ($1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', $5, $6, $7::uuid, $8, $9::jsonb, clock_timestamp())`,
      [
        randomUUID(),
        input.actorId,
        input.actorRole,
        input.operation,
        input.resourceType,
        input.resourceId,
        input.requestId ?? null,
        input.detail,
        JSON.stringify(input.newValue),
      ],
    );
  }
}
