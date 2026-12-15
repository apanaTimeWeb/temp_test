// RESPONSIBILITY: Write repository for atomic OTP consumption, attempt tracking, password hash update, and session revocation (Rule 7, 99).
// FLOW: Service -> PublicAuthPasswordResetWriteRepository -> Master PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type { ResetOutboxEventInput } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-types/public-auth-password-reset.types.js';

function extractReturningRows<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  if (raw.length === 2 && Array.isArray(raw[0]) && typeof raw[1] === 'number') {
    return raw[0] as T[];
  }
  return raw as T[];
}

@Injectable()
export class PublicAuthPasswordResetWriteRepository {
  /**
   * [Scope: MASTER_DB] Acquires transaction-scoped advisory lock per user credential.
   */
  async acquireUserLock(manager: EntityManager, userId: string): Promise<void> {
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`user_cred:${userId}`]);
  }

  /**
   * [Scope: MASTER_DB] Increments failed attempt count on the latest active OTP for an account (ISSUE-092).
   */
  async incrementFailedOtpAttempts(manager: EntityManager, userId: string): Promise<void> {
    await manager.query(
      `UPDATE public.password_reset_otps
       SET attempt_count = attempt_count + 1, updated_at = CURRENT_TIMESTAMP
       WHERE id = (
         SELECT id FROM public.password_reset_otps
         WHERE user_id = $1::uuid AND consumed_at IS NULL AND revoked_at IS NULL
         ORDER BY created_at DESC
         LIMIT 1
       )`,
      [userId],
    );
  }

  /**
   * [Scope: MASTER_DB] Atomically consumes OTP while rechecking attempt_count < max_attempts (ISSUE-093).
   */
  async consumeOtp(manager: EntityManager, otpId: string): Promise<boolean> {
    const consumed = extractReturningRows<{ id: string }>(await manager.query(
      `UPDATE public.password_reset_otps
       SET consumed_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE id = $1::uuid
         AND consumed_at IS NULL
         AND revoked_at IS NULL
         AND attempt_count < max_attempts
         AND expires_at > clock_timestamp()
       RETURNING id::text AS id`,
      [otpId],
    ));
    return Boolean(consumed[0]);
  }

  /**
   * [Scope: MASTER_DB] Updates password hash and returns true only if 1 active user row was updated (ISSUE-094).
   */
  async updateUserPassword(manager: EntityManager, userId: string, newPasswordHash: string): Promise<boolean> {
    const updated = extractReturningRows<{ id: string }>(await manager.query(
      `UPDATE public.users
       SET password_hash = $2, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1::uuid AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [userId, newPasswordHash],
    ));
    return Boolean(updated[0]);
  }

  /**
   * [Scope: MASTER_DB] Revokes all active sessions for the user.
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
   * [Scope: MASTER_DB] Appends durable reset/session-revocation event to `public.outbox_events`.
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
   * [Scope: MASTER_DB] Saves payload-bound idempotency record for `POST:/auth/reset-password`.
   */
  async saveIdempotencyRecord(
    manager: EntityManager,
    input: {
      idempotencyKey: string;
      actorId: string;
      requestFingerprint: string;
      responseStatus: number;
      responsePayload: unknown;
    },
  ): Promise<void> {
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
   * [Scope: MASTER_DB] Appends a PII-safe transactional record into `public.audit_logs` (Rule 30).
   */
  async insertAuditLog(
    manager: EntityManager,
    input: {
      actorId: string;
      actorRole: string;
      operation: string;
      resourceType: string;
      resourceId: string;
      detail: string;
      newValue: Record<string, unknown>;
    },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, detail, new_value, created_at)
       VALUES ($1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', $5, $6, $7, $8::jsonb, clock_timestamp())`,
      [
        randomUUID(),
        input.actorId,
        input.actorRole,
        input.operation,
        input.resourceType,
        input.resourceId,
        input.detail,
        JSON.stringify(input.newValue),
      ],
    );
  }
}
