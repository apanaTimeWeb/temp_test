// RESPONSIBILITY: Write-only repository for public auth sign-in session and attempt persistence (Rule 7, 99).
// FLOW: PublicAuthSignInService -> PublicAuthSignInWriteRepository -> Master PostgreSQL DataSource

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  CreateSignInSessionInput,
  RecordSignInAttemptInput,
  RotateSessionTokenInput,
  SignInOutboxEventInput,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-types/public-auth-sign-in.types.js';

const PUBLIC_AUTH_SYSTEM_ACTOR_ID = '00000000-0000-0000-0000-000000000000';

/**
 * Parameterized write repository persisting login attempts and user sessions.
 */
@Injectable()
export class PublicAuthSignInWriteRepository {
  /**
   * Inserts an immutable login attempt record into `public.user_login_attempts`.
   */
  async recordAttempt(manager: EntityManager, input: RecordSignInAttemptInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.user_login_attempts (id, user_id, occurred_at, device, browser, status, failure_reason)
       VALUES ($1::uuid, $2::uuid, clock_timestamp(), $3, $4, $5, $6)`,
      [randomUUID(), input.userId, 'web-public-auth', 'http-api', input.status, input.failureReason],
    );
  }

  /**
   * Inserts a new active session record into `public.user_sessions` (storing only the SHA-256 token hash).
   */
  async createSession(manager: EntityManager, input: CreateSignInSessionInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.user_sessions
        (id, user_id, device, last_seen_at, status, started_at, expires_at, session_token_hash, revision)
       VALUES ($1::uuid, $2::uuid, $3, clock_timestamp(), $4, clock_timestamp(), $5::timestamptz, $6, 0)`,
      [
        input.sessionId,
        input.userId,
        'web-public-auth',
        'ACTIVE',
        input.expiresAtIso,
        input.sessionTokenHash,
      ],
    );
  }

  /**
   * Rotates the persistent session's refresh token hash and slides its expiry timestamp atomically.
   */
  async rotateSessionToken(manager: EntityManager, input: RotateSessionTokenInput): Promise<void> {
    await manager.query(
      `UPDATE public.user_sessions
       SET session_token_hash = $1,
           expires_at = $2::timestamptz,
           last_seen_at = clock_timestamp(),
           revision = revision + 1,
           updated_at = clock_timestamp()
       WHERE id = $3::uuid
         AND user_id = $4::uuid
         AND deleted_at IS NULL`,
      [input.newSessionTokenHash, input.newExpiresAtIso, input.sessionId, input.userId],
    );
  }

  /**
   * Revokes a user session immediately (used on logout or refresh-token replay detection).
   */
  async revokeSessionById(manager: EntityManager, sessionId: string, userId: string): Promise<void> {
    await manager.query(
      `UPDATE public.user_sessions
       SET status = 'REVOKED',
           revoked_at = COALESCE(revoked_at, clock_timestamp()),
           revision = revision + 1,
           updated_at = clock_timestamp()
       WHERE id = $1::uuid
         AND user_id = $2::uuid
         AND deleted_at IS NULL`,
      [sessionId, userId],
    );
  }

  /**
   * [Scope: MASTER_DB] Stores a committed idempotency response bound to request_fingerprint.
   */
  async saveIdempotencyRecord(
    manager: EntityManager,
    input: {
      idempotencyKey: string;
      actorId: string;
      requestFingerprint: string;
      responseStatus: number;
      responsePayload: unknown;
      endpointKey?: string;
    },
  ): Promise<void> {
    if (!input.actorId) return;
    await manager.query(
      `INSERT INTO public.idempotency_keys
        (id, actor_id, tenant_scope_key, endpoint_key, idempotency_key, request_fingerprint, status, response_status, response_payload, expires_at, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, 'MASTER', $7, $3::uuid, $4, 'COMPLETED', $5, $6::jsonb, clock_timestamp() + interval '24 hours', clock_timestamp(), clock_timestamp())`,
      [
        randomUUID(),
        input.actorId,
        input.idempotencyKey,
        input.requestFingerprint,
        input.responseStatus,
        JSON.stringify(input.responsePayload),
        input.endpointKey ?? 'POST:/auth/login',
      ],
    );
  }

  /**
   * [Scope: MASTER_DB] Appends a durable domain event to `public.outbox_events`.
   */
  async insertOutboxEvent(manager: EntityManager, input: SignInOutboxEventInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, clock_timestamp(), 0, 'PENDING', clock_timestamp(), clock_timestamp())`,
      [
        randomUUID(),
        randomUUID(),
        input.eventType,
        input.aggregateId || PUBLIC_AUTH_SYSTEM_ACTOR_ID,
        JSON.stringify(input.payload),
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
