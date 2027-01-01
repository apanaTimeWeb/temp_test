// RESPONSIBILITY: Parameterized read, ownership check, and row-lock SQL queries for admin_lockers.
// FLOW: AdminLockersMatrixRepository -> read.repository.ts -> PostgreSQL

import {
  escapeLockerLikePattern,
  mapLockerRow,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminLockersMatrixDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';
import type {
  LockerListFilter,
  LockerSqlRow,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-types/admin-lockers-matrix.types.js';

const LOCKER_SELECT_COLS = `
  l.id::text AS id, l.library_id::text AS library_id, l.branch_id::text AS branch_id,
  b.name AS branch_name, l.locker_code, l.status::text AS status,
  l.allotted_by_staff_id::text AS allotted_by_staff_id, l.allotted_by_manager,
  l.allotted_member_id::text AS allotted_member_id,
  m.name AS student_name, m.member_code AS smart_id, m.phone AS student_phone,
  l.allotted_date::text AS allotted_date, l.expiry_date::text AS expiry_date, l.key_number, l.seat_number,
  l.lost_key_reported, l.lost_key_fine_minor::text AS lost_key_fine_minor`;

const LOCKER_FROM_JOINS = `
  FROM public.admin_lockers l
  LEFT JOIN public.admin_members m
    ON m.id = l.allotted_member_id AND m.library_id = l.library_id AND m.deleted_at IS NULL
  LEFT JOIN public.branches b
    ON b.id = l.branch_id AND b.library_id = l.library_id AND b.deleted_at IS NULL`;

export async function queryLockersList(
  manager: EntityManager,
  filter: LockerListFilter,
): Promise<{ items: AdminLockersMatrixDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = ` WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL`;
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND l.branch_id = $${params.length}::uuid`;
  }
  if (filter.status) {
    params.push(filter.status);
    whereSql += ` AND l.status = $${params.length}::public.admin_lockers_status_enum`;
  }
  if (filter.search) {
    params.push(`%${escapeLockerLikePattern(filter.search)}%`);
    const idx = params.length;
    whereSql += ` AND (l.locker_code ILIKE $${idx} ESCAPE '\\' OR COALESCE(l.allotted_by_manager, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(l.key_number, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(l.seat_number, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.name, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.phone, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE $${idx} ESCAPE '\\')`;
  }

  const countRows = (await manager.query(`SELECT COUNT(*)::text AS total ${LOCKER_FROM_JOINS}${whereSql}`, params)) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const rows = (await manager.query(
    `SELECT ${LOCKER_SELECT_COLS} ${LOCKER_FROM_JOINS}${whereSql}
     ORDER BY
      CASE WHEN l.locker_code ~ '[0-9]+$' THEN REGEXP_REPLACE(l.locker_code, '[0-9]+$', '') ELSE l.locker_code END ASC,
      CASE WHEN l.locker_code ~ '[0-9]+$' THEN LENGTH(REGEXP_REPLACE(l.locker_code, '^.*[^0-9]', '')) ELSE 0 END ASC,
      l.locker_code ASC, l.id ASC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  )) as LockerSqlRow[];
  return { items: rows.map(mapLockerRow), total };
}

export async function checkBranchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function checkMemberInBranch(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
        AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, memberId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function findMemberIdByCodeOrName(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  smartId?: string,
  studentName?: string,
): Promise<string | undefined> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        AND status = 'ACTIVE'::public.admin_members_status_enum
        AND (($3::text IS NOT NULL AND UPPER(member_code) = UPPER($3))
             OR ($4::text IS NOT NULL AND LOWER(name) = LOWER($4)))
      ORDER BY CASE WHEN ($3::text IS NOT NULL AND UPPER(member_code) = UPPER($3)) THEN 0 ELSE 1 END,
               created_at DESC, id DESC
      LIMIT 1`,
    [libraryId, branchId, smartId ?? null, studentName ?? null],
  )) as Array<{ id: string }>;
  return rows[0]?.id;
}

export async function lockLockerForUpdate(
  manager: EntityManager,
  libraryId: string,
  lockerId: string,
  branchId?: string,
): Promise<LockerSqlRow | null> {
  const rows = (await manager.query(
    `SELECT l.id::text AS id, l.library_id::text AS library_id, l.branch_id::text AS branch_id,
            l.locker_code, l.status::text AS status,
            l.allotted_by_staff_id::text AS allotted_by_staff_id, l.allotted_by_manager,
            l.allotted_member_id::text AS allotted_member_id, l.allotted_date::text AS allotted_date, l.expiry_date::text AS expiry_date,
            l.key_number, l.seat_number, l.lost_key_reported,
            l.lost_key_fine_minor::text AS lost_key_fine_minor
       FROM public.admin_lockers l
      WHERE l.library_id = $1::uuid AND l.id = $2::uuid
        AND ($3::uuid IS NULL OR l.branch_id = $3::uuid)
        AND l.deleted_at IS NULL
      FOR UPDATE OF l`,
    [libraryId, lockerId, branchId ?? null],
  )) as LockerSqlRow[];
  return rows[0] ?? null;
}

export interface LockerMemberPreviewItem {
  readonly id: string;
  readonly name: string;
  readonly smartId: string | null;
  readonly phoneMasked: string;
  readonly shiftName: string | null;
}

function maskPreviewPhone(raw?: string | null): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length < 6) return '—';
  return `${digits.slice(0, 2)}****${digits.slice(-4)}`;
}

/** Read-only member match preview scoped strictly to tenant and optional branch (zero writes). */
export async function queryLockerMemberPreview(
  manager: EntityManager,
  libraryId: string,
  branchId: string | undefined,
  rawQuery: string,
): Promise<LockerMemberPreviewItem[]> {
  const like = `%${escapeLockerLikePattern(rawQuery.trim())}%`;
  const params: unknown[] = [libraryId, like];
  const branchSql = branchId ? ` AND m.branch_id = $${params.push(branchId)}::uuid` : '';
  const rows = (await manager.query(
    `SELECT m.id::text AS id, m.name, m.member_code AS smart_id, m.phone,
            COALESCE((
              SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
                FROM public.admin_shifts sh2
               WHERE sh2.library_id = m.library_id AND sh2.deleted_at IS NULL
                 AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
            ), sh.name) AS shift_name
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh
         ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL
        AND m.status = 'ACTIVE'::public.admin_members_status_enum${branchSql}
        AND (m.name ILIKE $2 ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $2 ESCAPE '\\')
      ORDER BY m.name ASC, m.id ASC
      LIMIT 8`,
    params,
  )) as Array<{ id: string; name: string; smart_id: string | null; phone: string | null; shift_name: string | null }>;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    smartId: r.smart_id ?? null,
    phoneMasked: maskPreviewPhone(r.phone),
    shiftName: r.shift_name ?? null,
  }));
}
