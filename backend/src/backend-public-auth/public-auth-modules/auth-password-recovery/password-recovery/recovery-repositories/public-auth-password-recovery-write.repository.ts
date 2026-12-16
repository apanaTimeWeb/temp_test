// RESPONSIBILITY: Write repository for password recovery OTP revocation and issuance (Rule 7, 99).
// FLOW: Service -> PublicAuthPasswordRecoveryWriteRepository -> Master PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type { IssueRecoveryOtpInput } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-types/public-auth-password-recovery.types.js';

@Injectable()
export class PublicAuthPasswordRecoveryWriteRepository {
  /**
   * [Scope: MASTER_DB] Acquires transaction-scoped advisory lock per identity to serialize OTP issuance.
   */
  async acquireIdentityLock(manager: EntityManager, lockKey: string): Promise<void> {
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [lockKey]);
  }

  /**
   * [Scope: MASTER_DB] Revokes prior unconsumed OTPs for the account.
   */
  async revokeActiveOtps(manager: EntityManager, userId: string): Promise<void> {
    await manager.query(
      `UPDATE public.password_reset_otps
       SET revoked_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1::uuid AND consumed_at IS NULL AND revoked_at IS NULL`,
      [userId],
    );
  }

  /**
   * [Scope: MASTER_DB] Inserts a newly hashed recovery OTP record.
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
   * [Scope: MASTER_DB] Appends durable OTP delivery handoff event to `public.outbox_events`.
   */
  async insertDeliveryOutboxEvent(
    manager: EntityManager,
    input: { eventType: string; aggregateId: string; payload: Record<string, unknown> },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, clock_timestamp(), 0, 'PENDING', clock_timestamp(), clock_timestamp())`,
      [randomUUID(), randomUUID(), input.eventType, input.aggregateId, JSON.stringify(input.payload)],
    );
  }

  /**
   * [Scope: MASTER_DB] Saves idempotency response bound to `POST:/auth/forgot-password` for matched users (respects FK_idempotency_keys_users_actor_id).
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
    if (!input.actorId) return;
    await manager.query(
      `INSERT INTO public.idempotency_keys
        (id, actor_id, tenant_scope_key, endpoint_key, idempotency_key, request_fingerprint, status, response_status, response_payload, expires_at, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, 'MASTER', 'POST:/auth/forgot-password', $3::uuid, $4, 'COMPLETED', $5, $6::jsonb, clock_timestamp() + interval '24 hours', clock_timestamp(), clock_timestamp())`,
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
