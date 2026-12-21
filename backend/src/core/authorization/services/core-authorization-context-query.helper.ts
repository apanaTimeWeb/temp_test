// RESPONSIBILITY: Authoritative PostgreSQL query helpers for session, tenant/platform role scope, and permission resolution.
// FLOW: CoreAuthorizationContextService -> core-authorization-context-query.helper -> Master PostgreSQL

import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import { uuid } from '@/core/database/database-policy.js';

export interface ActiveSessionDbRow {
  readonly user_status?: string;
  readonly session_status?: string;
  readonly revoked_at?: Date | string | null;
  readonly expires_at?: Date | string | null;
}

/** Verifies user + session are ACTIVE, non-deleted, non-revoked, and unexpired in PostgreSQL; returns expiry timestamp (ms). */
export async function queryActiveSessionExpiryMs(
  ds: DataSource,
  actorId: string,
  sessionId: string,
): Promise<number> {
  const rows = (await ds.query(
    `SELECT u.status AS user_status,
            s.status AS session_status,
            s.revoked_at,
            s.expires_at
     FROM public.users u
     INNER JOIN public.user_sessions s ON s.user_id = u.id
     WHERE u.id = $1::uuid
       AND s.id = $2::uuid
       AND u.deleted_at IS NULL
       AND s.deleted_at IS NULL
     LIMIT 1`,
    [actorId, sessionId],
  )) as ActiveSessionDbRow[];

  const row = rows[0];
  if (!row) {
    throw new UnauthorizedException('AUTH.SESSION.REVOKED_OR_INVALID');
  }

  const userActive = String(row.user_status ?? '').toUpperCase() === 'ACTIVE';
  const sessionActive = String(row.session_status ?? '').toUpperCase() === 'ACTIVE';
  const notRevoked = row.revoked_at === null || row.revoked_at === undefined;
  const expiresAtMs =
    row.expires_at instanceof Date
      ? row.expires_at.getTime()
      : typeof row.expires_at === 'string'
        ? Date.parse(row.expires_at)
        : 0;

  if (!userActive || !sessionActive || !notRevoked || !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) {
    throw new UnauthorizedException('AUTH.SESSION.REVOKED_OR_INVALID');
  }
  return expiresAtMs;
}

/**
 * Verifies role assignment scope (platform vs active tenant library + optional branch) and resolves exact permissions
 * strictly from matching assignments (never mixing platform `library_id IS NULL` grants into tenant requests).
 */
export async function queryAuthoritativeRolePermissions(
  ds: DataSource,
  input: {
    readonly actorId: string;
    readonly role: string;
    readonly isPlatformRole: boolean;
    readonly libraryId?: string;
    readonly branchId?: string;
  },
): Promise<string[]> {
  if (input.isPlatformRole) {
    const assignmentRows = (await ds.query(
      `SELECT r.id::text AS role_id
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       WHERE rua.user_id = $1::uuid
         AND lower(r.name) = lower($2)
         AND rua.library_id IS NULL
         AND rua.branch_ref_id IS NULL
         AND rua.deleted_at IS NULL
         AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
       LIMIT 1`,
      [input.actorId, input.role],
    )) as Array<{ role_id: string }>;

    if (assignmentRows.length === 0) {
      throw new ForbiddenException('AUTH.ROLE.FORBIDDEN');
    }

    const permRows = (await ds.query(
      `SELECT DISTINCT p.permission_key
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       INNER JOIN public.permission_role_assignments pa ON pa.role_id = r.id AND pa.deleted_at IS NULL
       INNER JOIN public.permissions p ON p.id = pa.permission_id AND p.deleted_at IS NULL
       WHERE rua.user_id = $1::uuid
         AND lower(r.name) = lower($2)
         AND rua.library_id IS NULL
         AND rua.branch_ref_id IS NULL
         AND rua.deleted_at IS NULL
         AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())`,
      [input.actorId, input.role],
    )) as Array<{ permission_key: string }>;

    return permRows.map((row) => row.permission_key);
  }

  if (!uuid(input.libraryId)) {
    throw new ForbiddenException('AUTH.TENANT_CONTEXT.MISSING');
  }

  const libraryRows = (await ds.query(
    `SELECT id::text AS id
     FROM public.libraries
     WHERE id = $1::uuid
       AND deleted_at IS NULL
       AND UPPER(COALESCE(status, '')) <> 'SUSPENDED'
     LIMIT 1`,
    [input.libraryId],
  )) as Array<{ id: string }>;

  if (libraryRows.length === 0) {
    throw new ForbiddenException('AUTH.TENANT_CONTEXT.FORBIDDEN');
  }

  const assignmentRows = (await ds.query(
    `SELECT rua.library_id::text AS library_id,
            rua.branch_ref_id::text AS branch_id
     FROM public.role_user_assignments rua
     INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
     WHERE rua.user_id = $1::uuid
       AND lower(r.name) = lower($2)
       AND rua.library_id = $3::uuid
       AND rua.deleted_at IS NULL
       AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
       AND ($4::uuid IS NULL OR rua.branch_ref_id IS NULL OR rua.branch_ref_id = $4::uuid)
     ORDER BY rua.created_at ASC
     LIMIT 1`,
    [input.actorId, input.role, input.libraryId, input.branchId ?? null],
  )) as Array<{ library_id: string | null; branch_id: string | null }>;

  if (assignmentRows.length === 0) {
    throw new ForbiddenException('AUTH.TENANT_SCOPE.FORBIDDEN');
  }

  const permRows = (await ds.query(
    `SELECT DISTINCT p.permission_key
     FROM public.role_user_assignments rua
     INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
     INNER JOIN public.permission_role_assignments pa ON pa.role_id = r.id AND pa.deleted_at IS NULL
     INNER JOIN public.permissions p ON p.id = pa.permission_id AND p.deleted_at IS NULL
     WHERE rua.user_id = $1::uuid
       AND lower(r.name) = lower($2)
       AND rua.library_id = $3::uuid
       AND rua.deleted_at IS NULL
       AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
       AND ($4::uuid IS NULL OR rua.branch_ref_id IS NULL OR rua.branch_ref_id = $4::uuid)`,
    [input.actorId, input.role, input.libraryId, input.branchId ?? null],
  )) as Array<{ permission_key: string }>;

  return permRows.map((row) => row.permission_key);
}
