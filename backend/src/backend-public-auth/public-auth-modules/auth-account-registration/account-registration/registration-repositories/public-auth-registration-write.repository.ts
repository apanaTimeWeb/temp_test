// RESPONSIBILITY: Write repository for account registration, advisory locks, outbox, audit, and idempotency (Rule 7, 30, 41, 97, 99).
// FLOW: PublicAuthAccountRegistrationService -> PublicAuthRegistrationWriteRepository -> Master PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import {
  PublicAuthRegistrationMapper,
  type PublicAuthRegistrationDbRow,
} from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-mappers/public-auth-registration.mapper.js';

import type { EntityManager } from 'typeorm';
import type { PublicAuthRegistrationDomain } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-domain/public-auth-registration.domain.js';
import type {
  CreateRegistrationRecordInput,
  CreateRegistrationUserInput,
  InsertRegistrationAuditInput,
  InsertRegistrationOutboxInput,
  SaveRegistrationIdempotencyInput,
} from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-types/public-auth-registration.types.js';

/**
 * [Scope: MASTER_DB] Parameterized transactional writes and concurrency locks for account registration.
 */
@Injectable()
export class PublicAuthRegistrationWriteRepository {
  constructor(private readonly mapper: PublicAuthRegistrationMapper = new PublicAuthRegistrationMapper()) {}

  /**
   * Bounds query execution time inside the current transaction using `SET LOCAL statement_timeout` (Rule 97).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param timeoutMs Positive safe integer timeout in milliseconds.
   */
  async setTransactionStatementTimeout(manager: EntityManager, timeoutMs: number): Promise<void> {
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 60_000) {
      throw new InternalServerErrorException('REGISTRATION_TIMEOUT_CONFIG_INVALID');
    }
    await manager.query(`SET LOCAL statement_timeout = ${timeoutMs}`);
  }

  /**
   * Acquires PostgreSQL transaction-scoped advisory locks in sorted order to serialize duplicate
   * `idempotency_key`, `email`, and `phone` checks without deadlocks or schema changes (Rule 41).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param lockKeys Arbitrary key strings scoped to the registration intent.
   */
  async acquireAdvisoryLocks(manager: EntityManager, lockKeys: readonly string[]): Promise<void> {
    const ordered = [...new Set(lockKeys)].sort((a, b) => a.localeCompare(b));
    for (const lockKey of ordered) {
      await manager.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [lockKey]);
    }
  }

  /**
   * Inserts a new active owner identity row into `public.users`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param input Normalized identity payload and scrypt password hash.
   */
  async createUser(manager: EntityManager, input: CreateRegistrationUserInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.users (id, display_name, email, phone, status, revision, password_hash)
       VALUES ($1::uuid, $2, $3, $4, 'ACTIVE', 0, $5)`,
      [input.userId, input.ownerName, input.email, input.phone, input.passwordHash],
    );
  }

  /**
   * Grants the default initial `admin` role assignment in `public.role_user_assignments`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param roleId Authoritative `admin` role UUID.
   * @param userId Newly created owner user UUID.
   */
  async assignRole(manager: EntityManager, roleId: string, userId: string): Promise<void> {
    await manager.query(
      `INSERT INTO public.role_user_assignments (id, role_id, user_id, library_id, branch_ref_id, expires_at)
       VALUES ($1::uuid, $2::uuid, $3::uuid, NULL, NULL, NULL)
       ON CONFLICT DO NOTHING`,
      [randomUUID(), roleId, userId],
    );
  }

  /**
   * Persists the `PENDING_WIZARD` registration metadata row and guards `RETURNING`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param input Sanitized registration record values.
   * @returns Mapped `PublicAuthRegistrationDomain`.
   */
  async createRegistration(manager: EntityManager, input: CreateRegistrationRecordInput): Promise<PublicAuthRegistrationDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.public_auth_registrations
        (id, owner_name, library_name, email, phone, status, idempotency_key, user_id, library_id, revision)
       VALUES ($1::uuid, $2, $3, $4, $5, 'PENDING_WIZARD', $6, $7::uuid, NULL, 0)
       RETURNING id::text AS id, user_id::text AS user_id, owner_name, library_name, email, phone, status, idempotency_key, created_at`,
      [input.registrationId, input.ownerName, input.libraryName, input.email, input.phone, input.idempotencyKey, input.userId],
    )) as PublicAuthRegistrationDbRow[];

    if (!rows[0]) {
      throw new InternalServerErrorException('REGISTRATION_INSERT_EMPTY_RESULT');
    }
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * Persists a durable payload-bound idempotency record for `POST:/auth/signup` (Rule 103).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param input Key, verified actor UUID (matches `FK_idempotency_keys_users_actor_id`), SHA-256 fingerprint, status, and response payload.
   */
  async saveIdempotencyRecord(manager: EntityManager, input: SaveRegistrationIdempotencyInput): Promise<void> {
    if (!input.actorId || input.actorId.trim().length === 0) {
      throw new InternalServerErrorException('REGISTRATION_IDEMPOTENCY_ACTOR_REQUIRED');
    }
    await manager.query(
      `INSERT INTO public.idempotency_keys
        (id, actor_id, tenant_scope_key, endpoint_key, idempotency_key, request_fingerprint, status, response_status, response_payload, expires_at, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, 'MASTER', 'POST:/auth/signup', $3::uuid, $4, 'COMPLETED', $5, $6::jsonb, clock_timestamp() + interval '24 hours', clock_timestamp(), clock_timestamp())`,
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
   * Appends a durable domain event to `public.outbox_events` inside the same DB transaction (Rule 8 A.1).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param input Registered event type, aggregate UUID, and PII-minimized payload.
   */
  async insertOutboxEvent(manager: EntityManager, input: InsertRegistrationOutboxInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status, created_at, updated_at)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, clock_timestamp(), 0, 'PENDING', clock_timestamp(), clock_timestamp())`,
      [randomUUID(), randomUUID(), input.eventType, input.aggregateId, JSON.stringify(input.payload)],
    );
  }

  /**
   * Appends a PII-safe immutable audit record into `public.audit_logs` linked by `requestId` (Rule 30).
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param input Actor, operation, entity reference, optional correlation UUID, and redacted `newValue`.
   */
  async insertAuditLog(manager: EntityManager, input: InsertRegistrationAuditInput): Promise<void> {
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

  /** Inserts a DRAFT library row and links it to the owner's role assignment atomically (SEC-10). */
  async createDraftLibraryAndLinkAssignment(
    manager: EntityManager,
    input: {
      readonly libraryId: string;
      readonly assignmentId: string;
      readonly code: string;
      readonly name: string;
      readonly city: string;
      readonly state: string | null;
      readonly ownerName: string | null;
      readonly contactEmail: string | null;
      readonly contactPhone: string | null;
      readonly timezone: string;
    },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.libraries (
         id, code, name, city, state, owner_name, contact_email, contact_phone, timezone, status, revision
       ) VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, 'DRAFT', 0)`,
      [
        input.libraryId,
        input.code,
        input.name,
        input.city,
        input.state,
        input.ownerName,
        input.contactEmail,
        input.contactPhone,
        input.timezone,
      ],
    );
    await manager.query(
      `UPDATE public.role_user_assignments SET library_id = $2::uuid, updated_at = NOW() WHERE id = $1::uuid`,
      [input.assignmentId, input.libraryId],
    );
  }
}
