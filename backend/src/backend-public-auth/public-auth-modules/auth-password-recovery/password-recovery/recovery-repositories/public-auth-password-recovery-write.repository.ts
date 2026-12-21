// RESPONSIBILITY: Write repository for password recovery OTP revocation, issuance, locks, outbox, audit, and idempotency (Rule 7, 29, 30, 41, 97, 99).
// FLOW: PublicAuthPasswordRecoveryService -> PublicAuthPasswordRecoveryWriteRepository -> Master PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  InsertRecoveryAuditInput,
  InsertRecoveryOutboxInput,
  IssueRecoveryOtpInput,
  SaveRecoveryIdempotencyInput,
} from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-types/public-auth-password-recovery.types.js';

/**
 * [Scope: MASTER_DB] Parameterized transactional writes and advisory locks for password recovery.
 */
@Injectable()
export class PublicAuthPasswordRecoveryWriteRepository {
  /**
   * Bounds query execution time inside the current transaction using `SET LOCAL statement_timeout` (Rule 97).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param timeoutMs Positive safe integer timeout in milliseconds.
   */
  async setTransactionStatementTimeout(manager: EntityManager, timeoutMs: number): Promise<void> {
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 60_000) {
      throw new InternalServerErrorException('RECOVERY_TIMEOUT_CONFIG_INVALID');
    }
    await manager.query(`SET LOCAL statement_timeout = ${timeoutMs}`);
  }

  /**
   * Acquires 64-bit transaction-scoped advisory locks in deterministic sorted order to prevent deadlocks
   * and serialize concurrent OTP issuance for the same canonical identity/key (Rule 41).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param lockKeys Arbitrary lock key strings.
   */
  async acquireAdvisoryLocks(manager: EntityManager, lockKeys: readonly string[]): Promise<void> {
    const ordered = [...new Set(lockKeys)].sort((a, b) => a.localeCompare(b));
    for (const lockKey of ordered) {
      await manager.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [lockKey]);
    }
  }

  /**
   * Revokes all active non-deleted unconsumed OTPs for the matched account (`deleted_at IS NULL`, Rule 29).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param userId Matched `public.users.id` UUID.
   */
  async revokeActiveOtps(manager: EntityManager, userId: string): Promise<void> {
    await manager.query(
      `UPDATE public.password_reset_otps
       SET revoked_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1::uuid AND consumed_at IS NULL AND revoked_at IS NULL AND deleted_at IS NULL`,
      [userId],
    );
  }

  /**
   * Inserts a newly SHA-256 hashed recovery OTP record into `public.password_reset_otps`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param input OTP metadata and digest (never plaintext).
   */
  async issueOtp(manager: EntityManager, input: IssueRecoveryOtpInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.password_reset_otps
        (id, user_id, identity_channel, otp_digest, attempt_count, max_attempts, expires_at, idempotency_key_digest)
       VALUES ($1::uuid, $2::uuid, $3, $4, 0, $5, $6::timestamptz, $7)`,
      [
        input.otpId,
        input.userId,
        input.channel,
        input.otpDigest,
        input.maxAttempts,
        input.expiresAtIso,
        input.idempotencyKeyDigest,
      ],
    );
  }

  /**
   * Appends durable OTP delivery handoff event to `public.outbox_events` inside the same transaction (Rule 8 A.1).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param input Registered event type, aggregate UUID, and PII-minimized payload.
   */
  async insertDeliveryOutboxEvent(manager: EntityManager, input: InsertRecoveryOutboxInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, clock_timestamp(), 0, 'PENDING', clock_timestamp(), clock_timestamp())`,
      [randomUUID(), randomUUID(), input.eventType, input.aggregateId, JSON.stringify(input.payload)],
    );
  }

  /**
   * Saves idempotency response bound to `POST:/auth/forgot-password` for both matched (`actor_id = userId`)
   * and unmatched (`actor_id IS NULL`) accounts to preserve anti-enumeration and Rule 103 parity.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param input Key, matched user UUID or `null`, SHA-256 fingerprint, status, and response envelope.
   */
  async saveIdempotencyRecord(manager: EntityManager, input: SaveRecoveryIdempotencyInput): Promise<void> {
    const actorId = input.actorId && input.actorId.trim().length > 0 ? input.actorId.trim() : null;
    await manager.query(
      `INSERT INTO public.idempotency_keys
        (id, actor_id, tenant_scope_key, endpoint_key, idempotency_key, request_fingerprint, status, response_status, response_payload, expires_at, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, 'MASTER', 'POST:/auth/forgot-password', $3::uuid, $4, 'COMPLETED', $5, $6::jsonb, clock_timestamp() + interval '24 hours', clock_timestamp(), clock_timestamp())`,
      [
        randomUUID(),
        actorId,
        input.idempotencyKey,
        input.requestFingerprint,
        input.responseStatus,
        JSON.stringify(input.responsePayload),
      ],
    );
  }

  /**
   * Appends a PII-safe immutable audit record into `public.audit_logs` linked by `requestId` (Rule 30).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param input Actor, operation, resource reference, optional correlation UUID, and redacted `newValue`.
   */
  async insertAuditLog(manager: EntityManager, input: InsertRecoveryAuditInput): Promise<void> {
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
