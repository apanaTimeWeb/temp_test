// RESPONSIBILITY: Read repository for account registration idempotency and duplicate checks (Rule 7, Rule 39A, Rule 80).
// FLOW: PublicAuthAccountRegistrationService -> PublicAuthRegistrationReadRepository -> Master PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  PublicAuthRegistrationMapper,
  type PublicAuthRegistrationDbRow,
} from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-mappers/public-auth-registration.mapper.js';

import type { EntityManager } from 'typeorm';
import type { PublicAuthRegistrationDomain } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-domain/public-auth-registration.domain.js';
import type { RegistrationIdempotencyRecord } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-types/public-auth-registration.types.js';

/**
 * [Scope: MASTER_DB] Parameterized read queries supporting public owner account registration.
 */
@Injectable()
export class PublicAuthRegistrationReadRepository {
  constructor(private readonly mapper: PublicAuthRegistrationMapper = new PublicAuthRegistrationMapper()) {}

  /**
   * Finds an active `public.public_auth_registrations` row by its unique `idempotency_key`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param key Normalized idempotency key string.
   * @returns Domain registration record if present and not soft-deleted; otherwise `null`.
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
   * Checks whether a non-deleted `public.users` row already owns the normalized lowercase email.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param normalizedEmail Trimmed lowercase email address.
   * @returns `true` if a live user with this email exists.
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
   * Checks whether a non-deleted `public.users` row already owns the whitespace-stripped phone number.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param normalizedPhone Phone number with whitespace removed (`+91XXXXXXXXXX`).
   * @returns `true` if a live user with this phone exists.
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
   * Looks up the authoritative non-deleted `admin` role UUID from `public.roles`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @returns Role UUID string if provisioned; otherwise `null`.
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
   * Looks up an unexpired durable idempotency record bound to `POST:/auth/signup`.
   * @param manager Active transactional MASTER_DB EntityManager.
   * @param idempotencyKey Client-supplied UUIDv4 idempotency key.
   * @returns Idempotency record containing SHA-256 fingerprint and cached response, or `null`.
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
       WHERE tenant_scope_key = 'MASTER'
         AND endpoint_key = 'POST:/auth/signup'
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
  ): Promise<{ minLength: number; requireUpper: boolean; requireSymbol: boolean; requireNumbers: boolean | null } | null> {
    try {
      const rows = (await manager.query(
        `SELECT length, upper, symbol, require_numbers
         FROM public.superadmin_security_password_policy_records
         WHERE policy_key = 'default' AND deleted_at IS NULL
         LIMIT 1`,
      )) as Array<{ length: number; upper: boolean; symbol: boolean; require_numbers: boolean | null }>;
      const row = rows[0];
      if (!row) return null;
      return {
        minLength: Math.max(8, Number(row.length) || 8),
        requireUpper: Boolean(row.upper),
        requireSymbol: Boolean(row.symbol),
        requireNumbers: row.require_numbers ?? null,
      };
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
      if (code === '42P01') return null;
      throw err;
    }
  }

  /** Locks the caller's active `admin` role assignment for onboarding library linking (SEC-10). */
  async findAdminAssignmentForUpdate(
    manager: EntityManager,
    userId: string,
  ): Promise<{ id: string; libraryId: string | null } | null> {
    const rows = (await manager.query(
      `SELECT rua.id::text AS id, rua.library_id::text AS library_id
         FROM public.role_user_assignments rua
         JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
        WHERE rua.user_id = $1::uuid AND LOWER(r.name) = 'admin' AND rua.deleted_at IS NULL
        ORDER BY rua.created_at ASC LIMIT 1 FOR UPDATE`,
      [userId],
    )) as Array<{ id: string; library_id: string | null }>;
    if (!rows[0]) return null;
    return { id: rows[0].id, libraryId: rows[0].library_id };
  }

  /** Reads basic owner profile fields needed to seed a self-signup DRAFT library. */
  async findOwnerProfileById(
    manager: EntityManager,
    userId: string,
  ): Promise<{ displayName: string | null; email: string | null; phone: string | null } | null> {
    const rows = (await manager.query(
      `SELECT display_name, email, phone FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [userId],
    )) as Array<{ display_name?: string | null; email?: string | null; phone?: string | null }>;
    if (!rows[0]) return null;
    return {
      displayName: rows[0].display_name ?? null,
      email: rows[0].email ?? null,
      phone: rows[0].phone ?? null,
    };
  }
}
