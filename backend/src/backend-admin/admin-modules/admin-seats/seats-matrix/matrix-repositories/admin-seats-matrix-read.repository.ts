// RESPONSIBILITY: Parameterized read, ownership check, row-lock, and options SQL for seat matrix.
// FLOW: AdminSeatsMatrixRepository -> read.repository.ts -> PostgreSQL

import { mapMatrixCellRow } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-mappers/admin-seats-matrix.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSeatsMatrixCellDomain,
  AdminSeatsMatrixOptionsDomain,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';
import type {
  MatrixCellSqlRow,
  MatrixSeatLockRow,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-types/admin-seats-matrix.types.js';

export async function querySeatMatrix(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  limit = 100,
  offset = 0,
): Promise<{ items: AdminSeatsMatrixCellDomain[]; total: number }> {
  const baseParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
  const branchClause = branchId ? ' AND s.branch_id = $2::uuid' : '';
  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.admin_seats s WHERE s.library_id = $1::uuid${branchClause} AND s.deleted_at IS NULL`,
    baseParams,
  )) as Array<{ total: number }>;
  const total = Number(countRows[0]?.total ?? 0);

  const rows = (await manager.query(
    `SELECT s.id::text AS id, s.seat_code, s.zone_label, COALESCE(m.shift_id, s.shift_id)::text AS shift_id,
            s.branch_id::text AS branch_id, b.name AS branch_name,
            s.status::text AS hardware_status, m.name AS student_name, m.member_code, m.phone,
            sh.name AS shift_name, p.name AS plan_name, l.locker_code,
            m.join_date::text AS valid_from, m.expiry_date::text AS expiry_date,
            sa.shift_allocations
       FROM public.admin_seats s
       LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT mem.id, mem.name, mem.member_code, mem.phone, mem.shift_id, mem.plan_id, mem.locker_id, mem.join_date, mem.expiry_date
           FROM public.admin_members mem
          WHERE mem.seat_id = s.id AND mem.library_id = s.library_id AND mem.branch_id = s.branch_id
            AND mem.status = 'ACTIVE'::public.admin_members_status_enum AND mem.deleted_at IS NULL
          ORDER BY mem.created_at DESC, mem.id DESC
          LIMIT 1
       ) m ON true
       LEFT JOIN LATERAL (
         SELECT jsonb_object_agg(
                  sh_a.name,
                  jsonb_build_object(
                    'studentName', mem_a.name,
                    'memberCode', mem_a.member_code,
                    'phone', mem_a.phone,
                    'shiftId', sh_a.id::text,
                    'shiftName', sh_a.name,
                    'planName', pl_a.name,
                    'lockerCode', lk_a.locker_code,
                    'validFrom', mem_a.join_date::text,
                    'expiryDate', mem_a.expiry_date::text
                  )
                ) AS shift_allocations
           FROM (
             SELECT DISTINCT ON (eff.shift_id) mem_inner.id, mem_inner.name, mem_inner.member_code,
                    mem_inner.phone, eff.shift_id, mem_inner.plan_id, mem_inner.locker_id,
                    mem_inner.join_date, mem_inner.expiry_date, mem_inner.library_id
               FROM public.admin_members mem_inner
               CROSS JOIN LATERAL UNNEST(
                 CASE
                   WHEN mem_inner.shift_id IS NOT NULL THEN ARRAY[mem_inner.shift_id] || COALESCE(mem_inner.additional_shift_ids, '{}'::uuid[])
                   ELSE COALESCE(mem_inner.additional_shift_ids, '{}'::uuid[])
                 END
               ) AS eff(shift_id)
              WHERE mem_inner.seat_id = s.id AND mem_inner.library_id = s.library_id AND mem_inner.branch_id = s.branch_id
                AND mem_inner.status = 'ACTIVE'::public.admin_members_status_enum AND mem_inner.deleted_at IS NULL
                AND eff.shift_id IS NOT NULL
              ORDER BY eff.shift_id, mem_inner.created_at DESC, mem_inner.id DESC
           ) mem_a
           JOIN public.admin_shifts sh_a
             ON sh_a.id = mem_a.shift_id AND sh_a.library_id = mem_a.library_id AND sh_a.deleted_at IS NULL
           LEFT JOIN public.admin_membership_plans pl_a
             ON pl_a.id = mem_a.plan_id AND pl_a.library_id = mem_a.library_id AND pl_a.deleted_at IS NULL
           LEFT JOIN public.admin_lockers lk_a
             ON lk_a.id = mem_a.locker_id AND lk_a.library_id = mem_a.library_id AND lk_a.deleted_at IS NULL
       ) sa ON true
       LEFT JOIN public.admin_shifts sh ON sh.id = COALESCE(m.shift_id, s.shift_id) AND sh.library_id = s.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = s.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_lockers l ON l.id = m.locker_id AND l.library_id = s.library_id AND l.deleted_at IS NULL
      WHERE s.library_id = $1::uuid${branchClause} AND s.deleted_at IS NULL
      ORDER BY
        CASE WHEN s.seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(s.seat_code, '[0-9]+$', '') ELSE s.seat_code END ASC,
        CASE WHEN s.seat_code ~ '[0-9]+$' THEN LENGTH(REGEXP_REPLACE(s.seat_code, '^.*[^0-9]', '')) ELSE 0 END ASC,
        s.seat_code ASC, s.id ASC
      LIMIT $${baseParams.length + 1} OFFSET $${baseParams.length + 2}`,
    [...baseParams, limit, offset],
  )) as MatrixCellSqlRow[];

  const nowMs = Date.now();
  return { items: rows.map((r) => mapMatrixCellRow(r, nowMs)), total };
}

export async function queryMatrixOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminSeatsMatrixOptionsDomain> {
  const branchParams = branchId ? [libraryId, branchId] : [libraryId];
  const branchClause = branchId ? ' AND branch_id = $2::uuid' : '';
  const planBranchFilter = branchId
    ? ` AND (
          mp.branch_applicability IS NULL
          OR UPPER(TRIM(mp.branch_applicability)) IN ('ALL', 'ALL BRANCHES')
          OR EXISTS (
            SELECT 1 FROM unnest(string_to_array(mp.branch_applicability, ',')) AS tok
             WHERE NULLIF(LOWER(BTRIM(tok)), '') IS NOT NULL
               AND (
                 LOWER(BTRIM(tok)) = LOWER(BTRIM($2))
                 OR EXISTS (
                   SELECT 1 FROM public.branches b
                    WHERE b.id = $2::uuid
                      AND b.library_id = $1::uuid
                      AND b.deleted_at IS NULL
                      AND NULLIF(BTRIM(b.name), '') IS NOT NULL
                      AND LOWER(BTRIM(tok)) = LOWER(BTRIM(b.name))
                 )
               )
          )
        )`
    : '';
  const [shifts, rawPlans, lockers] = await Promise.all([
    manager.query(
      `SELECT id::text AS id, name, start_time AS "startTime", end_time AS "endTime"
         FROM public.admin_shifts
        WHERE library_id = $1::uuid${branchClause} AND active = true AND deleted_at IS NULL
        ORDER BY start_time ASC, name ASC, id ASC LIMIT 100`,
      branchParams,
    ) as Promise<AdminSeatsMatrixOptionsDomain['shifts']>,
    manager.query(
      `SELECT mp.id::text AS id, mp.name, mp.duration_days AS "durationDays",
              mp.compare_price_minor::bigint::text AS "comparePriceMinor",
              mp.applicable_shift_ids AS "applicableShiftIds",
              COALESCE(NULLIF(BTRIM(mp.shift_selection_mode), ''), 'ALL_SHIFTS') AS "shiftSelectionMode"
         FROM public.admin_membership_plans mp
        WHERE mp.library_id = $1::uuid AND mp.status = 'ACTIVE'::public.admin_membership_plans_status_enum AND mp.deleted_at IS NULL${planBranchFilter}
        ORDER BY mp.duration_days ASC, mp.name ASC, mp.id ASC LIMIT 100`,
      branchParams,
    ) as Promise<Array<{
      id: string;
      name: string;
      durationDays: number;
      comparePriceMinor?: string | null;
      applicableShiftIds?: unknown;
      shiftSelectionMode?: string;
    }>>,
    manager.query(
      `SELECT id::text AS id, locker_code AS "lockerCode"
         FROM public.admin_lockers
        WHERE library_id = $1::uuid${branchClause} AND status = 'FREE'::public.admin_lockers_status_enum AND deleted_at IS NULL
        ORDER BY
          CASE WHEN locker_code ~ '[0-9]+$' THEN REGEXP_REPLACE(locker_code, '[0-9]+$', '') ELSE locker_code END ASC,
          CASE WHEN locker_code ~ '[0-9]+$' THEN LENGTH(REGEXP_REPLACE(locker_code, '^.*[^0-9]', '')) ELSE 0 END ASC,
          locker_code ASC, id ASC LIMIT 500`,
      branchParams,
    ) as Promise<AdminSeatsMatrixOptionsDomain['lockers']>,
  ]);
  const plans: AdminSeatsMatrixOptionsDomain['plans'] = rawPlans.map((p) => ({
    id: p.id,
    name: p.name,
    durationDays: p.durationDays,
    comparePriceMinor: p.comparePriceMinor ?? null,
    applicableShiftIds: Array.isArray(p.applicableShiftIds)
      ? p.applicableShiftIds.map((x) => String(x ?? '').trim()).filter(Boolean)
      : [],
    shiftSelectionMode: p.shiftSelectionMode || 'ALL_SHIFTS',
  }));
  return { shifts, plans, lockers };
}

export async function lockMatrixSeatForUpdate(
  manager: EntityManager,
  libraryId: string,
  seatId: string,
  branchId?: string,
): Promise<MatrixSeatLockRow | null> {
  const rows = (await manager.query(
    `SELECT s.id::text AS id, s.branch_id::text AS branch_id, s.seat_code, s.status::text AS status, s.shift_id::text AS shift_id
       FROM public.admin_seats s
      WHERE s.library_id = $1::uuid AND s.id = $2::uuid
        AND ($3::uuid IS NULL OR s.branch_id = $3::uuid) AND s.deleted_at IS NULL
      FOR UPDATE OF s`,
    [libraryId, seatId, branchId ?? null],
  )) as MatrixSeatLockRow[];
  return rows[0] ?? null;
}

export async function checkMatrixSeatActiveMember(manager: EntityManager, libraryId: string, seatId: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS found FROM public.admin_members
      WHERE library_id = $1::uuid AND seat_id = $2::uuid
        AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, seatId],
  )) as Array<{ found: number }>;
  return Boolean(rows[0]);
}

export async function checkMatrixBranchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function checkMatrixShiftExists(manager: EntityManager, libraryId: string, branchId: string, shiftId: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, shiftId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}
