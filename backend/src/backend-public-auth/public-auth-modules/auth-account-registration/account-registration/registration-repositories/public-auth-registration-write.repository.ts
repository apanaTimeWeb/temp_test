// RESPONSIBILITY: Write repository for account registration user, role assignment, and registration row (Rule 7, 99).
// FLOW: Service -> PublicAuthRegistrationWriteRepository -> Master PostgreSQL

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
} from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-types/public-auth-registration.types.js';

const PUBLIC_AUTH_SYSTEM_ACTOR_ID = '00000000-0000-0000-0000-000000000000';

@Injectable()
export class PublicAuthRegistrationWriteRepository {
  constructor(private readonly mapper: PublicAuthRegistrationMapper = new PublicAuthRegistrationMapper()) {}

  /**
   * @description Executes createUser operation.
   * @returns Promise resolving to the operation result.
   */
  async createUser(manager: EntityManager, input: CreateRegistrationUserInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.users (id, display_name, email, phone, status, revision, password_hash)
       VALUES ($1::uuid, $2, $3, $4, 'ACTIVE', 0, $5)`,
      [input.userId, input.ownerName, input.email, input.phone, input.passwordHash],
    );
  }

  /**
   * @description Executes assignRole operation.
   * @returns Promise resolving to the operation result.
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
   * [Scope: MASTER_DB] Persists registration metadata row and guards RETURNING result.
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
   * [Scope: MASTER_DB] Saves payload-bound idempotency record for `/auth/signup`.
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
       VALUES ($1::uuid, $2::uuid, 'MASTER', 'POST:/auth/signup', $3::uuid, $4, 'COMPLETED', $5, $6::jsonb, clock_timestamp() + interval '24 hours', clock_timestamp(), clock_timestamp())`,
      [
        randomUUID(),
        input.actorId || PUBLIC_AUTH_SYSTEM_ACTOR_ID,
        input.idempotencyKey,
        input.requestFingerprint,
        input.responseStatus,
        JSON.stringify(input.responsePayload),
      ],
    );
  }

  /**
   * [Scope: MASTER_DB] Appends a durable outbox event for account registration.
   */
  async insertOutboxEvent(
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
