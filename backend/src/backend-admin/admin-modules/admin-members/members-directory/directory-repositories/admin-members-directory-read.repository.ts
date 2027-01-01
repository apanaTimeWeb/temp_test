// RESPONSIBILITY: Parameterized read, ownership check, row-lock, and form-options SQL queries for admin_members.
// FLOW: AdminMembersDirectoryRepository -> read.repository.ts -> PostgreSQL

import path from 'node:path';

import {
  escapeMemberLikePattern,
  mapMemberRow,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { readScopedFile, resolveLibraryStorageDir, resolveUploadRoot } from '@/core/storage/core-local-file-storage.service.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersDirectoryDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';
import type {
  MemberListFilter,
  MemberOptionsResult,
  MemberSqlRow,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

const MEMBER_SELECT_COLS = `
  m.id::text AS id, m.library_id::text AS library_id, m.branch_id::text AS branch_id,
  b.name AS branch_name, m.master_user_id::text AS master_user_id, m.member_code,
  m.name, m.email, m.phone, m.plan_id::text AS plan_id, p.name AS plan_name,
  m.shift_id::text AS shift_id,
  COALESCE((
    SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
      FROM public.admin_shifts sh2
     WHERE sh2.library_id = m.library_id AND sh2.deleted_at IS NULL
       AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
  ), sh.name) AS shift_name,
  m.seat_id::text AS seat_id, st.seat_code AS seat_number,
  m.locker_id::text AS locker_id, lk.locker_code AS locker_number,
  m.enquiry_id::text AS enquiry_id, m.category, m.department,
  m.status::text AS status, m.fee_status::text AS fee_status,
  m.join_date::text AS join_date, m.expiry_date::text AS expiry_date, m.total_paid_minor::text AS total_paid_minor,
  m.due_fee_minor::text AS due_fee_minor, m.currency, m.consecutive_absent_days,
  m.photo_storage_key, m.documents, m.created_at`;

const MEMBER_FROM_JOINS = `
  FROM public.admin_members m
  LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
  LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
  LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
  LEFT JOIN public.admin_seats st ON st.id = m.seat_id AND st.library_id = m.library_id AND st.deleted_at IS NULL
  LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.deleted_at IS NULL`;

export async function queryMembersList(
  manager: EntityManager,
  filter: MemberListFilter,
): Promise<{ items: AdminMembersDirectoryDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = ` WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL`;
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND m.branch_id = $${params.length}::uuid`;
  }
  if (filter.status) {
    params.push(filter.status);
    whereSql += ` AND m.status = $${params.length}::public.admin_members_status_enum`;
  }
  if (filter.search) {
    params.push(`%${escapeMemberLikePattern(filter.search)}%`);
    const idx = params.length;
    whereSql += ` AND (m.name ILIKE $${idx} ESCAPE '\\' OR m.email ILIKE $${idx} ESCAPE '\\' OR m.phone ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${idx} ESCAPE '\\')`;
  }

  const countRows = (await manager.query(`SELECT COUNT(*)::text AS total FROM public.admin_members m${whereSql}`, params)) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const rows = (await manager.query(
    `SELECT ${MEMBER_SELECT_COLS} ${MEMBER_FROM_JOINS}${whereSql}
     ORDER BY m.created_at DESC, m.id DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  )) as MemberSqlRow[];
  return { items: rows.map(mapMemberRow), total };
}

export async function queryMemberById(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  branchId?: string,
): Promise<AdminMembersDirectoryDomain | null> {
  const rows = (await manager.query(
    `SELECT ${MEMBER_SELECT_COLS} ${MEMBER_FROM_JOINS}
      WHERE m.library_id = $1::uuid AND m.id = $2::uuid
        AND ($3::uuid IS NULL OR m.branch_id = $3::uuid) AND m.deleted_at IS NULL
      LIMIT 1`,
    [libraryId, memberId, branchId ?? null],
  )) as MemberSqlRow[];
  return rows[0] ? mapMemberRow(rows[0]) : null;
}

export async function lockMemberForUpdate(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  branchId?: string,
): Promise<MemberSqlRow | null> {
  const rows = (await manager.query(
    `SELECT m.id::text AS id, m.library_id::text AS library_id, m.branch_id::text AS branch_id,
            m.master_user_id::text AS master_user_id, m.member_code, m.name, m.email, m.phone,
            m.plan_id::text AS plan_id, m.shift_id::text AS shift_id, m.seat_id::text AS seat_id,
            m.locker_id::text AS locker_id, m.enquiry_id::text AS enquiry_id, m.category, m.department,
            m.status::text AS status, m.fee_status::text AS fee_status, m.join_date::text AS join_date, m.expiry_date::text AS expiry_date,
            m.total_paid_minor::text AS total_paid_minor, m.due_fee_minor::text AS due_fee_minor,
            m.currency, m.consecutive_absent_days, m.photo_storage_key, m.documents, m.created_at
       FROM public.admin_members m
      WHERE m.library_id = $1::uuid AND m.id = $2::uuid
        AND ($3::uuid IS NULL OR m.branch_id = $3::uuid) AND m.deleted_at IS NULL
      FOR UPDATE OF m`,
    [libraryId, memberId, branchId ?? null],
  )) as MemberSqlRow[];
  return rows[0] ?? null;
}

export async function checkBranchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function queryMemberFormOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  includeMemberId?: string,
): Promise<MemberOptionsResult> {
  const branchParams = branchId ? [libraryId, branchId] : [libraryId];
  const branchClause = branchId ? ' AND branch_id = $2::uuid' : '';
  const memberBranchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
  const resourceParams = includeMemberId ? [...branchParams, includeMemberId] : branchParams;
  const memberParamIdx = includeMemberId ? resourceParams.length : 0;
  const seatStatusClause = includeMemberId
    ? ` AND (status = 'FREE'::public.admin_seats_status_enum OR id = (SELECT m.seat_id FROM public.admin_members m WHERE m.library_id = $1::uuid${memberBranchClause} AND m.id = $${memberParamIdx}::uuid AND m.deleted_at IS NULL))`
    : ` AND status = 'FREE'::public.admin_seats_status_enum`;
  const lockerStatusClause = includeMemberId
    ? ` AND (status = 'FREE'::public.admin_lockers_status_enum OR id = (SELECT m.locker_id FROM public.admin_members m WHERE m.library_id = $1::uuid${memberBranchClause} AND m.id = $${memberParamIdx}::uuid AND m.deleted_at IS NULL))`
    : ` AND status = 'FREE'::public.admin_lockers_status_enum`;
  const seatOrder = includeMemberId ? `(status <> 'FREE'::public.admin_seats_status_enum) DESC, seat_code ASC, id ASC` : `seat_code ASC, id ASC`;
  const lockerOrder = includeMemberId ? `(status <> 'FREE'::public.admin_lockers_status_enum) DESC, locker_code ASC, id ASC` : `locker_code ASC, id ASC`;
  const planBranchClause = branchId
    ? ` AND (
          branch_applicability IS NULL
          OR UPPER(TRIM(branch_applicability)) IN ('ALL', 'ALL BRANCHES')
          OR EXISTS (
            SELECT 1 FROM unnest(string_to_array(branch_applicability, ',')) AS tok
             WHERE NULLIF(LOWER(BTRIM(tok)), '') IS NOT NULL
               AND (
                 LOWER(BTRIM(tok)) = LOWER(BTRIM($2::text))
                 OR EXISTS (
                   SELECT 1 FROM public.branches b
                    WHERE b.library_id = $1::uuid
                      AND b.id = $2::uuid
                      AND b.deleted_at IS NULL
                      AND NULLIF(BTRIM(b.name), '') IS NOT NULL
                      AND LOWER(BTRIM(tok)) = LOWER(BTRIM(b.name))
                 )
               )
          )
        )`
    : '';
  const planStatusClause = includeMemberId
    ? ` AND (status = 'ACTIVE'::public.admin_membership_plans_status_enum OR id = (SELECT m.plan_id FROM public.admin_members m WHERE m.library_id = $1::uuid${memberBranchClause} AND m.id = $${memberParamIdx}::uuid AND m.deleted_at IS NULL))`
    : ` AND status = 'ACTIVE'::public.admin_membership_plans_status_enum`;
  const shiftActiveClause = includeMemberId
    ? ` AND (active = true OR EXISTS (SELECT 1 FROM public.admin_members m WHERE m.library_id = $1::uuid${memberBranchClause} AND m.id = $${memberParamIdx}::uuid AND m.deleted_at IS NULL AND (m.shift_id = public.admin_shifts.id OR public.admin_shifts.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))))`
    : ` AND active = true`;
  const planParams = includeMemberId ? [...branchParams, includeMemberId] : branchParams;
  const shiftParams = includeMemberId ? [...branchParams, includeMemberId] : branchParams;
  const [rawPlans, shifts, seats, lockers] = await Promise.all([
    manager.query(
      `SELECT id::text AS id, name, price_minor::text AS "priceMinor", duration_days AS "durationDays",
              compare_price_minor::bigint::text AS "comparePriceMinor",
              applicable_shift_ids AS "applicableShiftIds",
              COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS "shiftSelectionMode"
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid${planStatusClause} AND deleted_at IS NULL${planBranchClause}
        ORDER BY duration_days ASC, name ASC, id ASC LIMIT 100`,
      planParams,
    ) as Promise<Array<{
      id: string;
      name: string;
      priceMinor: string;
      durationDays: number;
      comparePriceMinor?: string | null;
      applicableShiftIds?: unknown;
      shiftSelectionMode?: string;
    }>>,
    manager.query(
      `SELECT id::text AS id, name, start_time AS "startTime", end_time AS "endTime"
         FROM public.admin_shifts
        WHERE library_id = $1::uuid${branchClause}${shiftActiveClause} AND deleted_at IS NULL
        ORDER BY start_time ASC, name ASC, id ASC LIMIT 100`,
      shiftParams,
    ) as Promise<MemberOptionsResult['shifts']>,
    manager.query(
      `SELECT id::text AS id, seat_code AS "seatCode"
         FROM public.admin_seats
        WHERE library_id = $1::uuid${branchClause}${seatStatusClause} AND deleted_at IS NULL
        ORDER BY ${seatOrder} LIMIT 500`,
      resourceParams,
    ) as Promise<MemberOptionsResult['seats']>,
    manager.query(
      `SELECT id::text AS id, locker_code AS "lockerCode"
         FROM public.admin_lockers
        WHERE library_id = $1::uuid${branchClause}${lockerStatusClause} AND deleted_at IS NULL
        ORDER BY ${lockerOrder} LIMIT 500`,
      resourceParams,
    ) as Promise<MemberOptionsResult['lockers']>,
  ]);
  const plans: MemberOptionsResult['plans'] = rawPlans.map((p) => ({
    id: p.id,
    name: p.name,
    priceMinor: p.priceMinor,
    durationDays: p.durationDays,
    comparePriceMinor: p.comparePriceMinor ?? null,
    applicableShiftIds: Array.isArray(p.applicableShiftIds)
      ? p.applicableShiftIds.map((x) => String(x ?? '').trim()).filter(Boolean)
      : [],
    shiftSelectionMode: p.shiftSelectionMode || 'ALL_SHIFTS',
  }));
  return { plans, shifts, seats, lockers };
}

export async function readAdminMemberPhotoFile(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  branchId?: string,
): Promise<{ buffer: Buffer; mimeType: string; fileName: string } | null> {
  const rows = (await manager.query(
    `SELECT photo_storage_key, photo_mime FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid
        AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL LIMIT 1`,
    [libraryId, memberId, branchId ?? null],
  )) as Array<{ photo_storage_key: string | null; photo_mime: string | null }>;
  const row = rows[0];
  if (!row || !row.photo_storage_key) return null;
  const legacyDir = path.resolve(resolveUploadRoot(), 'member-photos');
  const buffer = await readScopedFile(resolveLibraryStorageDir(libraryId, 'members/photos'), row.photo_storage_key, {
    legacyFallbackDir: legacyDir,
  });
  return { buffer, mimeType: row.photo_mime || 'application/octet-stream', fileName: row.photo_storage_key };
}
