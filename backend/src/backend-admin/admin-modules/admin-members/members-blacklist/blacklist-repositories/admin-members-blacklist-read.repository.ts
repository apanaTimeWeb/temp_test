// RESPONSIBILITY: Parameterized read, ownership check, and row-lock SQL queries for admin_blacklist_entries.
// FLOW: AdminMembersBlacklistRepository -> read.repository.ts -> PostgreSQL

import {
  escapeBlacklistLikePattern,
  mapBlacklistRow,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';
import type {
  BlacklistListFilter,
  BlacklistSqlRow,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-types/admin-members-blacklist.types.js';

const TENANT_TODAY_READ_SQL = `COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date FROM public.libraries l WHERE l.id = bl.library_id AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE)`;

const EFFECTIVE_BLACKLIST_STATUS_SQL = `CASE WHEN bl.status = 'BLACKLISTED'::public.admin_blacklist_entries_status_enum AND bl.ban_valid_until IS NOT NULL AND bl.ban_valid_until < ${TENANT_TODAY_READ_SQL} THEN 'EXPIRED' ELSE bl.status::text END`;

const BLACKLIST_SELECT_COLS = `
  bl.id::text AS id, bl.library_id::text AS library_id, bl.member_id::text AS member_id,
  bl.branch_id::text AS branch_id, b.name AS branch_name,
  bl.student_name, bl.phone, bl.reason,
  bl.category::text AS category, bl.ban_scope::text AS ban_scope,
  bl.ban_duration::text AS ban_duration, bl.blacklisted_by,
  bl.blacklisted_on::text AS blacklisted_on, bl.previous_seat, ${EFFECTIVE_BLACKLIST_STATUS_SQL} AS status,
  bl.ban_valid_until::text AS ban_valid_until, bl.incident_date::text AS incident_date, bl.incident_location, bl.fir_ref_no,
  bl.revoked_seat, bl.revoked_locker, bl.blocked_biometric, bl.confiscated_deposit,
  bl.incident_notes, bl.pardon_reason, bl.pardon_date::text AS pardon_date, bl.pardoned_by, bl.created_at`;

const BLACKLIST_FROM_JOINS = `
  FROM public.admin_blacklist_entries bl
  LEFT JOIN public.branches b
    ON b.id = bl.branch_id AND b.library_id = bl.library_id AND b.deleted_at IS NULL`;

export async function queryBlacklistEntries(
  manager: EntityManager,
  filter: BlacklistListFilter,
): Promise<{ items: AdminMembersBlacklistDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = ` WHERE bl.library_id = $1::uuid AND bl.deleted_at IS NULL`;
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND (bl.branch_id = $${params.length}::uuid OR bl.ban_scope::text = 'NETWORK_WIDE')`;
  }
  if (filter.status) {
    const normalizedStatus = filter.status.trim().toUpperCase();
    if (normalizedStatus === 'EXPIRED') {
      whereSql += ` AND (${EFFECTIVE_BLACKLIST_STATUS_SQL}) = 'EXPIRED'`;
    } else if (normalizedStatus === 'BLACKLISTED') {
      whereSql += ` AND (${EFFECTIVE_BLACKLIST_STATUS_SQL}) = 'BLACKLISTED'`;
    } else {
      params.push(filter.status);
      whereSql += ` AND bl.status = $${params.length}::public.admin_blacklist_entries_status_enum`;
    }
  }
  if (filter.search) {
    params.push(`%${escapeBlacklistLikePattern(filter.search)}%`);
    const idx = params.length;
    whereSql += ` AND (bl.student_name ILIKE $${idx} ESCAPE '\\' OR bl.phone ILIKE $${idx} ESCAPE '\\' OR bl.reason ILIKE $${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE $${idx} ESCAPE '\\')`;
  }

  const countRows = (await manager.query(`SELECT COUNT(*)::text AS total ${BLACKLIST_FROM_JOINS}${whereSql}`, params)) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const rows = (await manager.query(
    `SELECT ${BLACKLIST_SELECT_COLS} ${BLACKLIST_FROM_JOINS}${whereSql}
     ORDER BY bl.created_at DESC, bl.id DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  )) as BlacklistSqlRow[];
  return { items: rows.map(mapBlacklistRow), total };
}

export async function checkBranchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function checkMemberExists(manager: EntityManager, libraryId: string, memberId: string, branchId: string | null): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid
        AND ($3::uuid IS NULL OR branch_id = $3::uuid)
        AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, memberId, branchId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function findMemberByPhoneDigits(
  manager: EntityManager,
  libraryId: string,
  digits: string,
  branchId: string | null,
): Promise<string | null> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND ($3::uuid IS NULL OR branch_id = $3::uuid)
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $2
      LIMIT 1`,
    [libraryId, digits, branchId],
  )) as Array<{ id: string }>;
  return rows[0]?.id ?? null;
}

export async function lockBlacklistEntryForUpdate(
  manager: EntityManager,
  libraryId: string,
  entryId: string,
  branchId?: string,
): Promise<BlacklistSqlRow | null> {
  const rows = (await manager.query(
    `SELECT bl.id::text AS id, bl.library_id::text AS library_id, bl.member_id::text AS member_id,
            bl.branch_id::text AS branch_id, bl.student_name, bl.phone, bl.reason,
            bl.category::text AS category, bl.ban_scope::text AS ban_scope,
            bl.ban_duration::text AS ban_duration, bl.blacklisted_by,
            bl.blacklisted_on::text AS blacklisted_on, bl.previous_seat, bl.status::text AS status,
            bl.ban_valid_until::text AS ban_valid_until, bl.incident_date::text AS incident_date, bl.incident_location, bl.fir_ref_no,
            bl.revoked_seat, bl.revoked_locker, bl.blocked_biometric, bl.confiscated_deposit,
            bl.incident_notes, bl.pardon_reason, bl.pardon_date::text AS pardon_date, bl.pardoned_by, bl.created_at
       FROM public.admin_blacklist_entries bl
      WHERE bl.library_id = $1::uuid AND bl.id = $2::uuid
        AND ($3::uuid IS NULL OR bl.branch_id = $3::uuid)
        AND bl.deleted_at IS NULL
      FOR UPDATE OF bl`,
    [libraryId, entryId, branchId ?? null],
  )) as BlacklistSqlRow[];
  return rows[0] ?? null;
}

export async function findActorDisplayNameById(manager: EntityManager, actorId: string): Promise<string> {
  const rows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Administrator') AS display_name
       FROM public.users
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [actorId],
  )) as Array<{ display_name?: string }>;
  return String(rows[0]?.display_name ?? '').trim() || 'Administrator';
}

export async function findMemberAuditSnapshotById(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
): Promise<Record<string, unknown> | null> {
  const rows = (await manager.query(
    `SELECT status::text AS status, seat_id::text AS seat_id, locker_id::text AS locker_id
       FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, memberId],
  )) as Array<{ status?: string | null; seat_id?: string | null; locker_id?: string | null }>;
  if (!rows[0]) return null;
  return {
    memberId,
    status: rows[0].status ?? null,
    seatId: rows[0].seat_id ?? null,
    lockerId: rows[0].locker_id ?? null,
  };
}

export async function queryBlacklistSeatOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<Array<{ id: string; seatCode: string; branchId: string; status: string }>> {
  const params: unknown[] = [libraryId];
  let branchSql = '';
  if (branchId) {
    params.push(branchId);
    branchSql = ` AND s.branch_id = $2::uuid`;
  }
  const rows = (await manager.query(
    `SELECT s.id::text AS id, s.seat_code AS "seatCode", s.branch_id::text AS "branchId", s.status::text AS status
       FROM public.admin_seats s
      WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL${branchSql}
      ORDER BY
        CASE WHEN s.seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(s.seat_code, '[0-9]+$', '') ELSE s.seat_code END ASC,
        CASE WHEN s.seat_code ~ '[0-9]+$' THEN LENGTH(REGEXP_REPLACE(s.seat_code, '^.*[^0-9]', '')) ELSE 0 END ASC,
        s.seat_code ASC, s.id ASC
      LIMIT 500`,
    params,
  )) as Array<{ id: string; seatCode: string; branchId: string; status: string }>;
  return rows;
}
