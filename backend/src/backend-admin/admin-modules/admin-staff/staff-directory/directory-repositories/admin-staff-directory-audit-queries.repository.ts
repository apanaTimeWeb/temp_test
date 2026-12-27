// RESPONSIBILITY: Parameterized audit SQL queries for staff sessions, login history, and activity logs.
// FLOW: AdminStaffDirectoryService -> admin-staff-directory-audit-queries.repository -> PostgreSQL

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { AdminStaffDirectoryNotFoundException } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminStaffActivityDomain,
  AdminStaffLoginHistoryDomain,
  AdminStaffSessionDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

const toIso = (value: Date | string | null | undefined): string =>
  !value ? new Date(0).toISOString() : value instanceof Date ? value.toISOString() : String(value);

export async function queryStaffSessions(
  manager: EntityManager,
  libraryId: string,
  branchId: string | undefined,
  staffId: string | undefined,
  limit: number,
  offset: number,
): Promise<{ items: AdminStaffSessionDomain[]; total: number }> {
  const params: unknown[] = [libraryId, branchId ?? null, staffId ?? null];
  const joinWhere = `
       FROM public.user_sessions us
       INNER JOIN public.admin_staff s
         ON s.master_user_id = us.user_id AND s.library_id = $1::uuid AND s.deleted_at IS NULL
        AND ($2::uuid IS NULL OR s.branch_id = $2::uuid) AND ($3::uuid IS NULL OR s.id = $3::uuid)
      WHERE us.deleted_at IS NULL AND us.revoked_at IS NULL AND UPPER(us.status) = 'ACTIVE'
        AND (us.expires_at IS NULL OR us.expires_at > NOW())`;
  const countRows = (await manager.query(`SELECT COUNT(*)::int AS total ${joinWhere}`, params)) as Array<{ total: number }>;
  const rows = (await manager.query(
    `SELECT us.id::text AS id, s.id::text AS staff_id, s.name AS manager_name,
            COALESCE(NULLIF(TRIM(CONCAT_WS(' / ', us.device, us.browser)), ''), 'Unknown Device') AS operating_system,
            COALESCE(us.ip_address, '—') AS ip_address, COALESCE(us.location, '—') AS location,
            us.status, COALESCE(us.last_seen_at, us.started_at, us.created_at) AS last_seen_at
      ${joinWhere}
      ORDER BY us.last_seen_at DESC NULLS LAST, us.started_at DESC, us.id DESC
      LIMIT $4 OFFSET $5`,
    [...params, limit, offset],
  )) as Array<{ id: string; staff_id: string; manager_name: string; operating_system: string; ip_address: string; location: string; status: string; last_seen_at: Date | string }>;
  return {
    total: Number(countRows[0]?.total ?? 0),
    items: rows.map((r) => ({
      id: r.id, staffId: r.staff_id, managerName: r.manager_name, operatingSystem: r.operating_system,
      ipAddress: r.ip_address, location: r.location, status: r.status, lastSeenAt: toIso(r.last_seen_at),
    })),
  };
}

export async function revokeStaffSessionInDb(
  manager: EntityManager,
  libraryId: string,
  sessionId: string,
  branchId?: string,
): Promise<{ id: string; userId: string; staffId: string; branchId: string }> {
  const rows = extractReturningRows(await manager.query(
    `UPDATE public.user_sessions us
        SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW(), revision = us.revision + 1
       FROM public.admin_staff s
      WHERE us.id = $1::uuid AND us.user_id = s.master_user_id AND s.library_id = $2::uuid
        AND ($3::uuid IS NULL OR s.branch_id = $3::uuid)
        AND s.deleted_at IS NULL AND us.deleted_at IS NULL AND us.revoked_at IS NULL
        AND (us.expires_at IS NULL OR us.expires_at > NOW())
      RETURNING us.id::text AS id, us.user_id::text AS user_id, s.id::text AS staff_id, s.branch_id::text AS branch_id`,
    [sessionId, libraryId, branchId ?? null],
  )) as Array<{ id: string; user_id: string; staff_id: string; branch_id: string }>;
  if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
  return { id: rows[0]!.id, userId: rows[0]!.user_id, staffId: rows[0]!.staff_id, branchId: rows[0]!.branch_id };
}

export async function queryStaffLoginHistory(
  manager: EntityManager,
  libraryId: string,
  branchId: string | undefined,
  staffId: string | undefined,
  limit: number,
  offset: number,
): Promise<{ items: AdminStaffLoginHistoryDomain[]; total: number }> {
  const params: unknown[] = [libraryId, branchId ?? null, staffId ?? null];
  const join = `
       FROM public.user_login_attempts ula
       INNER JOIN public.admin_staff s
         ON s.master_user_id = ula.user_id AND s.library_id = $1::uuid AND s.deleted_at IS NULL
        AND ($2::uuid IS NULL OR s.branch_id = $2::uuid) AND ($3::uuid IS NULL OR s.id = $3::uuid)`;
  const countRows = (await manager.query(`SELECT COUNT(*)::int AS total ${join}`, params)) as Array<{ total: number }>;
  const rows = (await manager.query(
    `SELECT ula.id::text AS id, s.id::text AS staff_id, s.name AS manager_name,
            ula.occurred_at, ula.status, ula.failure_reason,
            COALESCE(host(ula.ip_address), '—') AS ip_address,
            COALESCE(NULLIF(TRIM(CONCAT_WS(' / ', ula.device, ula.browser)), ''), 'Unknown Device') AS device,
            COALESCE(NULLIF(BTRIM(ula.location), ''), '—') AS location
      ${join}
      ORDER BY ula.occurred_at DESC, ula.id DESC
      LIMIT $4 OFFSET $5`,
    [...params, limit, offset],
  )) as Array<{ id: string; staff_id: string; manager_name: string; occurred_at: Date | string; status: string; failure_reason: string | null; ip_address: string; device: string; location: string }>;
  return {
    total: Number(countRows[0]?.total ?? 0),
    items: rows.map((r) => ({
      id: r.id, staffId: r.staff_id, managerName: r.manager_name, occurredAt: toIso(r.occurred_at),
      status: r.status, failureReason: r.failure_reason ?? null, ipAddress: r.ip_address, device: r.device, location: r.location,
    })),
  };
}

export async function queryStaffActivity(
  manager: EntityManager,
  libraryId: string,
  branchId: string | undefined,
  staffId: string | undefined,
  limit: number,
  offset: number,
): Promise<{ items: AdminStaffActivityDomain[]; total: number }> {
  const params: unknown[] = [libraryId, branchId ?? null, staffId ?? null];
  const fromWhere = `
       FROM public.audit_logs al
       LEFT JOIN public.admin_staff actor_staff
         ON actor_staff.master_user_id = al.actor_id AND actor_staff.library_id = al.library_id AND actor_staff.deleted_at IS NULL
       LEFT JOIN public.users actor_user
         ON actor_user.id = al.actor_id AND actor_user.deleted_at IS NULL
       LEFT JOIN public.admin_staff target_staff
         ON target_staff.library_id = al.library_id
        AND target_staff.deleted_at IS NULL
        AND (
          (UPPER(COALESCE(al.resource_type, '')) = 'STAFF' AND target_staff.id::text = al.resource_id)
          OR (UPPER(COALESCE(al.resource_type, '')) = 'STAFF_SESSION' AND target_staff.id::text = COALESCE(al.new_value->>'staffId', al.old_value->>'staffId'))
        )
      WHERE al.library_id = $1::uuid AND (actor_staff.id IS NOT NULL OR target_staff.id IS NOT NULL OR al.resource_type ILIKE '%staff%')
        AND ($2::uuid IS NULL
          OR target_staff.branch_id = $2::uuid
          OR (al.new_value->>'branchId') = $2::text
          OR (al.old_value->>'branchId') = $2::text
          OR (target_staff.id IS NULL AND actor_staff.branch_id = $2::uuid))
        AND ($3::uuid IS NULL
          OR target_staff.id = $3::uuid
          OR actor_staff.id = $3::uuid
          OR al.resource_id = $3::text
          OR (al.new_value->>'staffId') = $3::text
          OR (al.old_value->>'staffId') = $3::text)`;
  const countRows = (await manager.query(`SELECT COUNT(*)::int AS total ${fromWhere}`, params)) as Array<{ total: number }>;
  const rows = (await manager.query(
    `SELECT al.id::text AS id, COALESCE(target_staff.id, actor_staff.id)::text AS staff_id,
            COALESCE(NULLIF(BTRIM(actor_staff.name), ''), NULLIF(BTRIM(actor_user.display_name), ''), NULLIF(BTRIM(al.actor_role), ''), 'Unknown Actor') AS actor_name,
            al.operation, al.outcome, al.resource_type, al.resource_id, al.reason AS detail, al.occurred_at
      ${fromWhere}
      ORDER BY al.occurred_at DESC, al.id DESC
      LIMIT $4 OFFSET $5`,
    [...params, limit, offset],
  )) as Array<{ id: string; staff_id: string | null; actor_name: string; operation: string; outcome: string; resource_type: string | null; resource_id: string | null; detail: string | null; occurred_at: Date | string }>;
  return {
    total: Number(countRows[0]?.total ?? 0),
    items: rows.map((r) => ({
      id: r.id, staffId: r.staff_id ?? null, actorName: r.actor_name, operation: r.operation,
      outcome: r.outcome, resourceType: r.resource_type ?? null, resourceId: r.resource_id ?? null,
      detail: r.detail ?? null, occurredAt: toIso(r.occurred_at),
    })),
  };
}
