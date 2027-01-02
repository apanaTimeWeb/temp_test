// RESPONSIBILITY: Write-only repository for public auth sign-in session, attempt, audit, and outbox persistence (Rule 7, 99).
// FLOW: PublicAuthSignInService -> PublicAuthSignInWriteRepository -> Master PostgreSQL DataSource

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable } from '@nestjs/common';

import { PUBLIC_AUTH_SIGN_IN_TX_TIMEOUT_MS } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';

import type { EntityManager } from 'typeorm';
import type {
  CreateSignInSessionInput,
  RecordSignInAttemptInput,
  RotateSessionTokenInput,
  SignInAuditLogInput,
  SignInOutboxEventInput,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-types/public-auth-sign-in.types.js';

function normalizeSafeIp(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const mapped = trimmed.startsWith('::ffff:') ? trimmed.slice(7) : trimmed;
  if (trimmed.startsWith('::ffff:') && isIP(mapped) === 4) return mapped;
  return isIP(trimmed) > 0 ? trimmed : null;
}

function extractReturningRows<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  if (raw.length === 2 && Array.isArray(raw[0]) && typeof raw[1] === 'number') {
    return raw[0] as T[];
  }
  return raw as T[];
}

/**
 * Parameterized write repository persisting login attempts, user sessions,
 * idempotency records, outbox events, and immutable audit logs.
 */
@Injectable()
export class PublicAuthSignInWriteRepository {
  /** Applies bounded local statement timeout inside the current transaction (Rule 97). */
  async applyTransactionTimeout(manager: EntityManager, timeoutMs = PUBLIC_AUTH_SIGN_IN_TX_TIMEOUT_MS): Promise<void> {
    const safeMs = Math.max(1_000, Math.min(30_000, Math.trunc(timeoutMs)));
    await manager.query(`SET LOCAL statement_timeout = ${safeMs}`);
  }

  /** Acquires a 64-bit transaction-scoped advisory lock hashed from the supplied key (deadlock-safe when sorted). */
  async acquireAdvisoryLock(manager: EntityManager, lockKey: string): Promise<void> {
    await manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [lockKey]);
  }

  /** Persists remaining hashed MFA recovery codes after consuming a single-use code. */
  async updateMfaRecoveryCodes(manager: EntityManager, userId: string, remainingHashes: readonly string[]): Promise<void> {
    await manager.query(
      `UPDATE public.users
          SET mfa_recovery_codes_hashes = $2::jsonb,
              updated_at = clock_timestamp()
        WHERE id = $1::uuid AND deleted_at IS NULL`,
      [userId, JSON.stringify(remainingHashes)],
    );
  }

  /** Marks a consumed single-use backup code as used in `public.user_mfa_backup_codes`. */
  async markMfaBackupCodeUsed(manager: EntityManager, userId: string, matchedHash: string): Promise<void> {
    await manager.query(
      `UPDATE public.user_mfa_backup_codes
          SET used_at = clock_timestamp()
        WHERE user_id = $1::uuid
          AND LOWER(code_hash) = LOWER($2)
          AND used_at IS NULL`,
      [userId, matchedHash],
    );
  }

  /** Inserts an immutable login attempt record into `public.user_login_attempts`. */
  async recordAttempt(manager: EntityManager, input: RecordSignInAttemptInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.user_login_attempts (id, user_id, library_id, attempted_email_masked, occurred_at, device, browser, location, status, failure_reason, ip_address)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, clock_timestamp(), $5, $6, $7, $8, $9, $10::inet)`,
      [
        randomUUID(),
        input.userId,
        input.libraryId ?? null,
        input.attemptedEmailMasked ?? null,
        input.device?.trim() || 'Web Client',
        input.browser?.trim() || 'Web Client',
        input.location?.trim().slice(0, 120) || null,
        input.status,
        input.failureReason,
        normalizeSafeIp(input.ipAddress),
      ],
    );
  }

  /** Inserts a new active session record into `public.user_sessions` (SHA-256 token hash only). */
  async createSession(manager: EntityManager, input: CreateSignInSessionInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.user_sessions
        (id, user_id, device, browser, location, last_seen_at, status, started_at, expires_at, session_token_hash, ip_address, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, clock_timestamp(), $6, clock_timestamp(), $7::timestamptz, $8, $9::varchar(64), 0)`,
      [
        input.sessionId,
        input.userId,
        input.device?.trim() || 'Web Client',
        input.browser?.trim() || 'Web Client',
        input.location?.trim().slice(0, 120) || null,
        'ACTIVE',
        input.expiresAtIso,
        input.sessionTokenHash,
        normalizeSafeIp(input.ipAddress),
      ],
    );
  }

  /** Rotates the persistent session's refresh token hash and slides its expiry atomically. */
  async rotateSessionToken(manager: EntityManager, input: RotateSessionTokenInput): Promise<boolean> {
    const rows = extractReturningRows<{ id: string }>(await manager.query(
      `UPDATE public.user_sessions
       SET session_token_hash = $1,
           expires_at = $2::timestamptz,
           last_seen_at = clock_timestamp(),
           revision = revision + 1,
           updated_at = clock_timestamp()
       WHERE id = $3::uuid
         AND user_id = $4::uuid
         AND deleted_at IS NULL
         AND revoked_at IS NULL
         AND status = 'ACTIVE'
       RETURNING id::text AS id`,
      [input.newSessionTokenHash, input.newExpiresAtIso, input.sessionId, input.userId],
    ));
    return rows.length > 0;
  }

  /** Revokes an active user session immediately; returns true when an active row transitioned to REVOKED. */
  async revokeSessionById(manager: EntityManager, sessionId: string, userId: string): Promise<boolean> {
    const rows = extractReturningRows<{ id: string }>(await manager.query(
      `UPDATE public.user_sessions
       SET status = 'REVOKED',
           revoked_at = COALESCE(revoked_at, clock_timestamp()),
           revision = revision + 1,
           updated_at = clock_timestamp()
       WHERE id = $1::uuid
         AND user_id = $2::uuid
         AND deleted_at IS NULL
         AND status <> 'REVOKED'
       RETURNING id::text AS id`,
      [sessionId, userId],
    ));
    return rows.length > 0;
  }

  /** [Scope: MASTER_DB] Stores a committed idempotency response bound to `request_fingerprint`. */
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

  /** [Scope: MASTER_DB] Appends a durable domain event to `public.outbox_events` (Rule 50). */
  async insertOutboxEvent(manager: EntityManager, input: SignInOutboxEventInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, clock_timestamp(), 0, 'PENDING', clock_timestamp(), clock_timestamp())`,
      [
        randomUUID(),
        randomUUID(),
        input.eventType,
        input.aggregateId || randomUUID(),
        JSON.stringify(input.payload),
      ],
    );
  }

  /** [Scope: MASTER_DB] Appends a PII-safe transactional record into `public.audit_logs` (Rule 30). */
  async insertAuditLog(manager: EntityManager, input: SignInAuditLogInput): Promise<void> {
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
