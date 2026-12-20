// RESPONSIBILITY: Transactional provisioning, role/library/staff sync, and audit+outbox helpers for users-directory repository.
// FLOW: SuperadminUsersDirectorySearchRepository -> superadmin-users-directory-provisioning.helpers.ts -> PostgreSQL TX

import { randomUUID } from 'node:crypto';

import { SUPERADMIN_USERS_DIRECTORY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-events.constants.js';
import {
  SuperadminUsersDirectoryConflictException,
  SuperadminUsersDirectoryValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import {
  UUID_REGEX,
  toAdminStaffStatus,
  toUsersTableStatus,
  type TxQueryRunner,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.helpers.js';

import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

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
    const userRows = (await tx.query(
      `INSERT INTO public.users (id, display_name, email, username, phone, status, revision, password_hash, is_temporary_password)
       VALUES ($1::uuid, $2, $3, $4, $5, $6, 0, $7, $8)
       ON CONFLICT (email) DO UPDATE SET display_name = EXCLUDED.display_name, username = EXCLUDED.username,
         phone = COALESCE(EXCLUDED.phone, public.users.phone), status = EXCLUDED.status,
         password_hash = EXCLUDED.password_hash, is_temporary_password = EXCLUDED.is_temporary_password,
         revision = public.users.revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE public.users.deleted_at IS NULL RETURNING id::text AS id`,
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
  const explicitLib = record.libraryId && UUID_REGEX.test(record.libraryId) ? record.libraryId : null;
  let libraryId: string | null = null;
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
  const roleId = roleRows[0]?.id;
  if (roleId && userId) {
    await tx.query(`UPDATE public.role_user_assignments SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND role_id <> $2::uuid AND deleted_at IS NULL`, [userId, roleId]);
    const existing = (await tx.query(`SELECT id::text AS id FROM public.role_user_assignments WHERE user_id = $1::uuid AND role_id = $2::uuid AND deleted_at IS NULL LIMIT 1`, [userId, roleId])) as Array<{ id: string }>;
    if (existing.length === 0) {
      await tx.query(`INSERT INTO public.role_user_assignments (id, user_id, role_id, library_id) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid)`, [randomUUID(), userId, roleId, libraryId]);
    } else if (libraryId) {
      await tx.query(`UPDATE public.role_user_assignments SET library_id = COALESCE(library_id, $1::uuid), updated_at = CURRENT_TIMESTAMP WHERE id = $2::uuid`, [libraryId, existing[0].id]);
    }
  }
  return libraryId;
}

export async function syncAdminStaffForDirectoryUserTx(
  tx: TxQueryRunner,
  record: SuperadminDirectoryUserRecord,
  masterUserId: string | null,
  resolvedLibraryId: string | null,
): Promise<void> {
  const email = record.email.trim().toLowerCase().slice(0, 254);
  if (record.role.toLowerCase() !== 'manager') {
    if (masterUserId) await tx.query(`UPDATE public.admin_staff SET status = 'DEACTIVATED', deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE master_user_id = $1::uuid AND deleted_at IS NULL`, [masterUserId]);
    return;
  }
  let libraryId = resolvedLibraryId;
  if (!libraryId) {
    const branchLib = (await tx.query(`SELECT library_id::text AS library_id FROM public.branches WHERE deleted_at IS NULL AND (id::text = $1 OR lower(name) = lower($1) OR lower(code) = lower($1)) ORDER BY created_at ASC LIMIT 1`, [record.branch])) as Array<{ library_id: string | null }>;
    libraryId = branchLib[0]?.library_id ?? null;
  }
  if (!libraryId) return;
  const branchRows = (await tx.query(
    `SELECT id::text AS id, (id::text = $2 OR lower(name) = lower($2) OR lower(code) = lower($2)) AS exact_match
     FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL
     ORDER BY (id::text = $2 OR lower(name) = lower($2) OR lower(code) = lower($2)) DESC, CASE WHEN status = 'active' THEN 0 ELSE 1 END, created_at ASC LIMIT 1`,
    [libraryId, record.branch],
  )) as Array<{ id: string; exact_match: boolean }>;
  const matched = branchRows[0];
  const staffStatus = toAdminStaffStatus(record.status);
  const safeName = (record.name.trim() || record.username.trim() || email).slice(0, 120);
  const safeUsername = record.username.trim().slice(0, 60);
  const phoneTrimmed = record.phone?.trim();
  const safePhone = (phoneTrimmed && phoneTrimmed.length > 0 ? phoneTrimmed : 'N/A').slice(0, 32);
  const staffCode = `MGR-${(masterUserId ?? record.id).replace(/-/g, '').slice(0, 6).toUpperCase() || '000001'}`.slice(0, 32);
  const existing = (await tx.query(
    `SELECT id::text AS id, branch_id::text AS branch_id FROM public.admin_staff WHERE deleted_at IS NULL
     AND (($1::uuid IS NOT NULL AND master_user_id = $1::uuid) OR (library_id = $2::uuid AND (lower(email) = lower($3) OR lower(username) = lower($4))))
     ORDER BY ($1::uuid IS NOT NULL AND master_user_id = $1::uuid) DESC LIMIT 1`,
    [masterUserId, libraryId, email, safeUsername],
  )) as Array<{ id: string; branch_id: string }>;
  if (existing.length > 0) {
    const targetBranch = matched?.exact_match ? matched.id : existing[0]!.branch_id;
    await tx.query(
      `UPDATE public.admin_staff SET master_user_id = COALESCE(master_user_id, $2::uuid), branch_id = $3::uuid, name = $4, username = $5, email = LOWER($6), phone = COALESCE($7, phone), role_label = 'Manager', status = $8, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL`,
      [existing[0]!.id, masterUserId, targetBranch, safeName, safeUsername, email, phoneTrimmed ? phoneTrimmed.slice(0, 32) : null, staffStatus],
    );
    return;
  }
  if (!matched?.id) return;
  await tx.query(
    `INSERT INTO public.admin_staff (library_id, branch_id, master_user_id, staff_code, name, username, email, phone, role_label, status, base_salary_minor, currency)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, LOWER($7), $8, 'Manager', $9, 0, 'INR') ON CONFLICT DO NOTHING`,
    [libraryId, matched.id, masterUserId, staffCode, safeName, safeUsername, email, safePhone, staffStatus],
  );
}

export function resolveDirectoryOutboxEvent(operation: string): string {
  if (operation === 'CREATE_DIRECTORY_USER') return SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_CREATED;
  if (operation === 'DELETE_DIRECTORY_USER') return SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_DELETED;
  if (operation === 'BULK_WHATSAPP_DISPATCH') return SUPERADMIN_USERS_DIRECTORY_EVENTS.WHATSAPP_DISPATCHED;
  return SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_UPDATED;
}

export async function insertDirectoryAuditAndOutboxTx(
  tx: TxQueryRunner,
  opts: {
    actor: UsersDirectoryActorContext;
    actorUuid: string | null;
    meta: { requestId: string | null; actorRole: string; ipAddress: string | null };
    operation: string;
    resourceId: string;
    aggregateId: string;
    oldValue?: Record<string, unknown>;
    newValue: Record<string, unknown>;
    outboxPayload: Record<string, unknown>;
  },
): Promise<void> {
  if (opts.oldValue) {
    await tx.query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value, ip_address)
       VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'DIRECTORY_USER', $5::text, $6::uuid, $7::jsonb, $8::jsonb, $9::inet)`,
      [randomUUID(), opts.actorUuid, opts.meta.actorRole, opts.operation, opts.resourceId, opts.meta.requestId, JSON.stringify(opts.oldValue), JSON.stringify(opts.newValue), opts.meta.ipAddress],
    );
  } else {
    await tx.query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, ip_address)
       VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'DIRECTORY_USER', $5::text, $6::uuid, $7::jsonb, $8::inet)`,
      [randomUUID(), opts.actorUuid, opts.meta.actorRole, opts.operation, opts.resourceId, opts.meta.requestId, JSON.stringify(opts.newValue), opts.meta.ipAddress],
    );
  }
  await tx.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES ($1::uuid, $2::uuid, $3::text, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), randomUUID(), resolveDirectoryOutboxEvent(opts.operation), opts.aggregateId, JSON.stringify(opts.outboxPayload)],
  );
}
