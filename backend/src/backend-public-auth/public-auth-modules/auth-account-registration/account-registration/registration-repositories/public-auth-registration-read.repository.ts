// RESPONSIBILITY: Read repository for account registration idempotency and duplicate checks (Rule 7, 39A).
// FLOW: Service -> PublicAuthRegistrationReadRepository -> Master PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  PublicAuthRegistrationMapper,
  type PublicAuthRegistrationDbRow,
} from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-mappers/public-auth-registration.mapper.js';

import type { EntityManager } from 'typeorm';
import type { PublicAuthRegistrationDomain } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-domain/public-auth-registration.domain.js';
import type { RegistrationIdempotencyRecord } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-types/public-auth-registration.types.js';

@Injectable()
export class PublicAuthRegistrationReadRepository {
  constructor(private readonly mapper: PublicAuthRegistrationMapper = new PublicAuthRegistrationMapper()) {}

  /**
   * @description Executes findByIdempotencyKey operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdempotencyKey(manager: EntityManager, key: string): Promise<PublicAuthRegistrationDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, user_id::text AS user_id, owner_name, library_name, email, phone, status, idempotency_key, created_at
       FROM public.public_auth_registrations
       WHERE idempotency_key = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [key],
    )) as PublicAuthRegistrationDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * @description Executes existsByEmail operation.
   * @returns Promise resolving to the operation result.
   */
  async existsByEmail(manager: EntityManager, normalizedEmail: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.users
       WHERE lower(btrim(email)) = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [normalizedEmail],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /**
   * @description Executes existsByPhone operation.
   * @returns Promise resolving to the operation result.
   */
  async existsByPhone(manager: EntityManager, normalizedPhone: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.users
       WHERE regexp_replace(btrim(phone), '\\s+', '', 'g') = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [normalizedPhone],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: MASTER_DB] Finds the authoritative `admin` role ID.
   */
  async findAdminRoleId(manager: EntityManager): Promise<string | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.roles
       WHERE lower(name) = 'admin' AND deleted_at IS NULL
       LIMIT 1`,
    )) as Array<{ id: string }>;
    return rows[0]?.id ?? null;
  }

  /**
   * [Scope: MASTER_DB] Looks up an idempotency record bound to `POST:/auth/signup`.
   */
  async findIdempotencyRecord(
    manager: EntityManager,
    idempotencyKey: string,
  ): Promise<RegistrationIdempotencyRecord | null> {
    const rows = (await manager.query(
      `SELECT idempotency_key::text AS idempotency_key,
              btrim(request_fingerprint) AS request_fingerprint,
              response_status,
              response_payload
       FROM public.idempotency_keys
       WHERE endpoint_key = 'POST:/auth/signup'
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
