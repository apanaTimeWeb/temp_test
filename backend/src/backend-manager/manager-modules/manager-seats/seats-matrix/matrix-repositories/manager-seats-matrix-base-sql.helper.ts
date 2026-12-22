// RESPONSIBILITY: Parameterized tenant-date and branch-scoped SQL builders and shift resolver for seats-matrix (Rule 75).
// FLOW: ManagerSeatsMatrixRepositoryBase -> manager-seats-matrix-base-sql.helper.ts

import {
  ManagerSeatsMatrixForbiddenException,
  ManagerSeatsMatrixNotFoundException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';

import type { EntityManager } from 'typeorm';

export const buildSqlQuery1 = (
  where: string,
  dateIdx: number,
  limitIdx?: number,
  offsetIdx?: number,
): string => `SELECT
        s.id AS uuid,
        s.seat_code,
        s.status,
        s.zone_label,
        m.name AS student_name,
        m.gender AS student_gender,
        m.member_code AS smart_id,
        sh.name AS shift_name,
        m.expiry_date::text AS expiry_date,
        (m.expiry_date IS NOT NULL AND m.expiry_date BETWEEN $${dateIdx}::date AND ($${dateIdx}::date + INTERVAL '3 days')::date) AS is_expiring
       FROM public.admin_seats s
       LEFT JOIN public.admin_members m
         ON m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.seat_id = s.id AND m.deleted_at IS NULL AND m.status = 'ACTIVE'::public.admin_members_status_enum
       LEFT JOIN public.admin_shifts sh
         ON sh.id = COALESCE(m.shift_id, s.shift_id) AND sh.library_id = s.library_id AND sh.branch_id = s.branch_id AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY s.seat_code ASC, s.id ASC${limitIdx && offsetIdx ? `
      LIMIT $${limitIdx} OFFSET $${offsetIdx}` : ' LIMIT 1'}`;

export const buildSqlQuery2 = (
  where: string,
  dateIdx: number,
  limitIdx: number,
  offsetIdx: number,
): string => `SELECT
        m.id,
        m.name AS student_name,
        m.member_code AS smart_id,
        s.seat_code AS seat_no,
        COALESCE(sh.name, 'Full Day') AS shift_name,
        lk.locker_code AS locker_no,
        COALESCE(m.join_date, $${dateIdx}::date)::text AS valid_from,
        m.expiry_date::text AS valid_till,
        GREATEST(0, COALESCE((m.expiry_date - $${dateIdx}::date)::int, 0)) AS days_left,
        m.status AS member_status
       FROM public.admin_members m
       JOIN public.admin_seats s
         ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh
         ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_lockers lk
         ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.branch_id = m.branch_id AND lk.deleted_at IS NULL
      WHERE ${where}
      ORDER BY s.seat_code ASC, m.id ASC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}`;

export async function resolveBranchShiftForAllocation(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  dtoShiftId: string | undefined,
  memberShiftId: string | null,
  shiftName: string | undefined,
): Promise<string | null> {
  if (dtoShiftId) {
    const check = (await manager.query(
      `SELECT id, branch_id FROM public.admin_shifts WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, dtoShiftId],
    )) as Array<{ id: string; branch_id: string }>;
    if (!check[0]) throw new ManagerSeatsMatrixNotFoundException('Shift not found');
    if (check[0].branch_id !== branchId) throw new ManagerSeatsMatrixForbiddenException('Shift belongs to a different branch');
    return dtoShiftId;
  }
  if (memberShiftId) return memberShiftId;
  if (shiftName?.trim()) {
    const shiftRows = (await manager.query(
      `SELECT id FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(name) LIKE LOWER($3) AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId, branchId, `%${shiftName.trim()}%`],
    )) as Array<{ id: string }>;
    if (shiftRows[0]?.id) return shiftRows[0].id;
  }
  const fallback = (await manager.query(
    `SELECT id FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ id: string }>;
  return fallback[0]?.id ?? null;
}
