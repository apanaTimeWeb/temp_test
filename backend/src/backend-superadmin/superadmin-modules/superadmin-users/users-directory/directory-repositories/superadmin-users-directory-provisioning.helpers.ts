// RESPONSIBILITY: Transactional public.users, role, and library sync helpers for users-directory repository (Rule 75 <= 120L).
// FLOW: SuperadminUsersDirectorySearchRepository -> superadmin-users-directory-provisioning.helpers.ts -> PostgreSQL TX

import { randomUUID } from 'node:crypto';

import {
  SuperadminUsersDirectoryConflictException,
  SuperadminUsersDirectoryValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import {
  UUID_REGEX,
  toUsersTableStatus,
  type TxQueryRunner,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.helpers.js';

import type { SuperadminDirectoryUserRecord } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export async function resolveAuditableActorIdTx(tx: TxQueryRunner, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(`SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [actorId])) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function syncMasterUserTx(
  tx: TxQueryRunner,
  record: SuperadminDirectoryUserRecord,
  passwordHash?: string,
  isTemporaryPassword?: boolean,
): Promise<string | null> {
  const normalizedEmail = record.email.trim().toLowerCase();
  const statusUpper = toUsersTableStatus(record.status);
  if (passwordHash) {
    // SEC-04: Never overwrite an existing user's password hash on email collision.
    const userRows = (await tx.query(
      `INSERT INTO public.users (id, display_name, email, username, phone, status, revision, password_hash, is_temporary_password)
       VALUES ($1::uuid, $2, $3, $4, $5, $6, 0, $7, $8)
       ON CONFLICT (email) DO NOTHING
       RETURNING id::text AS id`,
      [record.id, record.name, normalizedEmail, record.username, record.phone ?? null, statusUpper, passwordHash, Boolean(isTemporaryPassword)],
    )) as Array<{ id: string }>;
    if (userRows.length === 0) throw new SuperadminUsersDirectoryConflictException('USERS.DIRECTORY.DUPLICATE_USER');
    return userRows[0]?.id ?? (UUID_REGEX.test(record.id) ? record.id : null);
  }
  const recordUuid = UUID_REGEX.test(record.id) ? record.id : null;
  const updated = (await tx.query(
    `UPDATE public.users SET display_name = $2, username = $3, phone = COALESCE($4, phone), status = $5,
       revision = revision + 1, updated_at = CURRENT_TIMESTAMP
     WHERE deleted_at IS NULL AND (($1::uuid IS NOT NULL AND id = $1::uuid) OR LOWER(email) = LOWER($6))
     RETURNING id::text AS id`,
    [recordUuid, record.name, record.username, record.phone ?? null, statusUpper, normalizedEmail],
  )) as Array<{ id: string }>;
  const masterUserId = updated[0]?.id ?? recordUuid;
  if (masterUserId && statusUpper !== 'ACTIVE') {
    await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND status = 'ACTIVE'`, [masterUserId]);
  }
  return masterUserId;
}

export async function resolveRoleAndLibraryTx(
  tx: TxQueryRunner,
  record: SuperadminDirectoryUserRecord,
  userId: string | null,
): Promise<string | null> {
  const targetRole = record.role.toLowerCase();
  let roleRows = (await tx.query(`SELECT id::text AS id FROM public.roles WHERE lower(name) = lower($1) AND deleted_at IS NULL LIMIT 1`, [targetRole])) as Array<{ id: string }>;
  if (roleRows.length === 0) {
    const inserted = (await tx.query(`INSERT INTO public.roles (id, name, description, revision) VALUES ($1::uuid, $2, $3, 0) ON CONFLICT DO NOTHING RETURNING id::text AS id`, [randomUUID(), targetRole, `System ${targetRole} role`])) as Array<{ id: string }>;
    roleRows = inserted.length > 0 ? inserted : ((await tx.query(`SELECT id::text AS id FROM public.roles WHERE lower(name) = lower($1) AND deleted_at IS NULL LIMIT 1`, [targetRole])) as Array<{ id: string }>);
  }
  let libraryId: string | null = null;
  if (targetRole !== 'superadmin') {
    const explicitLib = record.libraryId && UUID_REGEX.test(record.libraryId) ? record.libraryId : null;
    if (explicitLib) {
      const libRows = (await tx.query(`SELECT id::text AS id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL AND status <> 'SUSPENDED' LIMIT 1`, [explicitLib])) as Array<{ id: string }>;
      if (libRows.length === 0) throw new SuperadminUsersDirectoryValidationException('USERS.DIRECTORY.LIBRARY_UNAVAILABLE');
      libraryId = libRows[0]?.id ?? null;
    } else if (userId) {
      const assigned = (await tx.query(`SELECT library_id::text AS library_id FROM public.role_user_assignments WHERE user_id = $1::uuid AND library_id IS NOT NULL AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1`, [userId])) as Array<{ library_id: string | null }>;
      libraryId = assigned[0]?.library_id ?? null;
    }
    if (!libraryId) {
      const libRows = (await tx.query(`SELECT id::text AS id FROM public.libraries WHERE deleted_at IS NULL AND status <> 'SUSPENDED' ORDER BY (lower(name) = lower($1) OR lower(code) = lower($1)) DESC, created_at ASC LIMIT 1`, [record.branch])) as Array<{ id: string }>;
      libraryId = libRows[0]?.id ?? null;
    }
  }
  const roleId = roleRows[0]?.id;
  if (roleId && userId) {
    const removedRoles = (await tx.query(
      `UPDATE public.role_user_assignments SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND role_id <> $2::uuid AND deleted_at IS NULL RETURNING id::text AS id`,
      [userId, roleId],
    )) as Array<{ id?: string }>;
    if (Array.isArray(removedRoles) && removedRoles.length > 0) {
      await tx.query(
        `UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND status = 'ACTIVE' AND revoked_at IS NULL`,
        [userId],
      );
    }
    const existing = (await tx.query(`SELECT id::text AS id FROM public.role_user_assignments WHERE user_id = $1::uuid AND role_id = $2::uuid AND deleted_at IS NULL LIMIT 1`, [userId, roleId])) as Array<{ id: string }>;
    if (existing.length === 0) {
      await tx.query(`INSERT INTO public.role_user_assignments (id, user_id, role_id, library_id) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid)`, [randomUUID(), userId, roleId, libraryId]);
    } else if (libraryId && targetRole !== 'superadmin') {
      await tx.query(`UPDATE public.role_user_assignments SET library_id = COALESCE(library_id, $1::uuid), updated_at = CURRENT_TIMESTAMP WHERE id = $2::uuid`, [libraryId, existing[0].id]);
    }
  }
  return libraryId;
}
