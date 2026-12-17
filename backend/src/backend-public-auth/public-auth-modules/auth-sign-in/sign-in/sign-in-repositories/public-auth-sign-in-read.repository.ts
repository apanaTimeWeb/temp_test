// RESPONSIBILITY: Read-only repository for public auth sign-in against core identity/role tables (Rule 7, 39A).
// FLOW: PublicAuthSignInService -> PublicAuthSignInReadRepository -> Master PostgreSQL DataSource

import { Injectable } from '@nestjs/common';

import {
  PublicAuthSignInMapper,
  type PublicAuthSignInUserDbRow,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-mappers/public-auth-sign-in.mapper.js';

import type { EntityManager } from 'typeorm';
import type { PublicAuthSignInUserDomain } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in.domain.js';
import type { ActiveSessionLookupRecord, SignInIdempotencyRecord } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-types/public-auth-sign-in.types.js';

/**
 * Parameterized read repository querying `public.users`, `public.role_user_assignments`,
 * and `public.user_login_attempts` (tables owned by `src/core/identity` and `src/core/authorization`).
 */
@Injectable()
export class PublicAuthSignInReadRepository {
  constructor(private readonly mapper: PublicAuthSignInMapper = new PublicAuthSignInMapper()) {}

  /**
   * Finds an active (non-deleted) user by normalized lowercase email.
   */
  async findUserByEmail(manager: EntityManager, normalizedEmail: string): Promise<PublicAuthSignInUserDomain | null> {
    const rows = (await manager.query(
      `SELECT u.id::text AS id,
              u.email,
              u.display_name,
              u.password_hash,
              u.status,
              COALESCE((to_jsonb(u)->>'is_temporary_password')::boolean, false) AS is_temporary_password
       FROM public.users u
       WHERE lower(btrim(u.email)) = $1 AND u.deleted_at IS NULL
       LIMIT 1`,
      [normalizedEmail],
    )) as PublicAuthSignInUserDbRow[];

    const row = rows[0];
    return row ? this.mapper.toDomain(row) : null;
  }

  /**
   * Counts consecutive/recent failed login attempts within the lockout observation window (Rule 54).
   */
  async countRecentFailedAttempts(
    manager: EntityManager,
    userId: string,
    windowMinutes: number,
  ): Promise<number> {
    const rows = (await manager.query(
      `SELECT COUNT(*)::int AS failed_count
       FROM public.user_login_attempts
       WHERE user_id = $1::uuid
         AND status = 'FAILED'
         AND occurred_at >= clock_timestamp() - ($2::int * interval '1 minute')`,
      [userId, windowMinutes],
    )) as Array<{ failed_count: number | string }>;

    const count = Number(rows[0]?.failed_count ?? 0);
    return Number.isFinite(count) ? count : 0;
  }

  /**
   * Returns all active, non-expired role names assigned to the user.
   */
  async findAssignedRolesByUserId(manager: EntityManager, userId: string): Promise<string[]> {
    const roleRows = (await manager.query(
      `SELECT lower(r.name) AS role_name
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       WHERE rua.user_id = $1::uuid
         AND rua.deleted_at IS NULL
         AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())`,
      [userId],
    )) as Array<{ role_name: string }>;

    return roleRows.map((row) => row.role_name);
  }

  /**
   * Loads authoritative tenant scope (`libraryId`, `branchId`) and permission keys
   * from `role_user_assignments` and `permission_role_assignments` for the signed-in role.
   */
  async findAuthorizationClaimsByUserAndRole(
    manager: EntityManager,
    userId: string,
    roleName: string,
  ): Promise<{ libraryId?: string; branchId?: string; permissions: string[] }> {
    const scopeRows = (await manager.query(
      `SELECT rua.library_id::text AS library_id, rua.branch_ref_id::text AS branch_id
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       WHERE rua.user_id = $1::uuid
         AND lower(r.name) = lower($2)
         AND rua.deleted_at IS NULL
         AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
       ORDER BY rua.created_at ASC
       LIMIT 1`,
      [userId, roleName],
    )) as Array<{ library_id: string | null; branch_id: string | null }>;

    const permRows = (await manager.query(
      `SELECT DISTINCT p.permission_key
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       INNER JOIN public.permission_role_assignments pa ON pa.role_id = r.id AND pa.deleted_at IS NULL
       INNER JOIN public.permissions p ON p.id = pa.permission_id AND p.deleted_at IS NULL
       WHERE rua.user_id = $1::uuid
         AND lower(r.name) = lower($2)
         AND rua.deleted_at IS NULL
         AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())`,
      [userId, roleName],
    )) as Array<{ permission_key: string }>;

    return {
      libraryId: scopeRows[0]?.library_id ?? undefined,
      branchId: scopeRows[0]?.branch_id ?? undefined,
      permissions: permRows.map((r) => r.permission_key),
    };
  }

  /**
   * Loads and row-locks a persistent session joined with its user for refresh token verification & rotation.
   */
  async findSessionForRefresh(
    manager: EntityManager,
    sessionId: string,
    userId: string,
  ): Promise<ActiveSessionLookupRecord | null> {
    const rows = (await manager.query(
      `SELECT s.id::text AS session_id,
              s.user_id::text AS user_id,
              s.status AS session_status,
              s.revoked_at,
              s.expires_at,
              s.session_token_hash,
              s.revision,
              u.email,
              u.display_name,
              u.status AS user_status,
              COALESCE((to_jsonb(u)->>'is_temporary_password')::boolean, false) AS is_temporary_password
       FROM public.user_sessions s
       INNER JOIN public.users u ON u.id = s.user_id
       WHERE s.id = $1::uuid
         AND s.user_id = $2::uuid
         AND s.deleted_at IS NULL
         AND u.deleted_at IS NULL
       LIMIT 1
       FOR UPDATE OF s`,
      [sessionId, userId],
    )) as Array<{
      session_id: string;
      user_id: string;
      session_status: string;
      revoked_at: Date | string | null;
      expires_at: Date | string | null;
      session_token_hash: string | null;
      revision: number;
      email: string;
      display_name: string;
      user_status: string;
      is_temporary_password?: boolean;
    }>;

    const row = rows[0];
    if (!row) return null;
    return {
      sessionId: row.session_id,
      userId: row.user_id,
      sessionStatus: row.session_status,
      revokedAt: row.revoked_at,
      expiresAt: row.expires_at,
      sessionTokenHash: row.session_token_hash,
      revision: Number(row.revision ?? 0),
      email: row.email,
      displayName: row.display_name,
      userStatus: row.user_status,
      isTemporaryPassword: Boolean(row.is_temporary_password),
    };
  }

  /**
   * Verifies that a tenant library remains active (not deleted or suspended).
   */
  async isLibraryActive(manager: EntityManager, libraryId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id
       FROM public.libraries
       WHERE id = $1::uuid
         AND deleted_at IS NULL
         AND UPPER(COALESCE(status, '')) <> 'SUSPENDED'
       LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  /**
   * [Scope: MASTER_DB] Looks up an existing idempotency record for an auth endpoint.
   */
  async findIdempotencyRecord(
    manager: EntityManager,
    idempotencyKey: string,
    endpointKey = 'POST:/auth/login',
  ): Promise<SignInIdempotencyRecord | null> {
    const rows = (await manager.query(
      `SELECT idempotency_key::text AS idempotency_key,
              btrim(request_fingerprint) AS request_fingerprint,
              status,
              response_status,
              response_payload
       FROM public.idempotency_keys
       WHERE endpoint_key = $2
         AND idempotency_key = $1::uuid
         AND (expires_at IS NULL OR expires_at > clock_timestamp())
       LIMIT 1`,
      [idempotencyKey, endpointKey],
    )) as Array<{
      idempotency_key: string;
      request_fingerprint: string;
      status: string;
      response_status: number | null;
      response_payload: unknown;
    }>;

    const row = rows[0];
    if (!row) return null;
    return {
      idempotencyKey: row.idempotency_key,
      requestFingerprint: row.request_fingerprint,
      status: row.status,
      responseStatus: row.response_status,
      responsePayload: row.response_payload,
    };
  }
}
