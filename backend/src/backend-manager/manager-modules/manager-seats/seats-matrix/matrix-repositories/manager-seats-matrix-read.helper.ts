// RESPONSIBILITY: Paginated read helpers for seats-matrix candidates, shifts, and history (Rule 75).
// FLOW: ManagerSeatsMatrixRepository -> manager-seats-matrix-read.helper.ts -> PostgreSQL

import { MANAGER_SEATS_MATRIX_MAX_CANDIDATES } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import { assertBranchBelongsToLibrary } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatsMatrixQueryDto } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import type {
  SeatMatrixCandidateRow,
  SeatMatrixHistoryItem,
  SeatMatrixShiftRow,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

function escapeLike(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

export async function queryCandidatesPaged(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  query: ManagerSeatsMatrixQueryDto = {},
): Promise<{ items: SeatMatrixCandidateRow[]; total: number; page: number; limit: number }> {
  if (branchId) await assertBranchBelongsToLibrary(manager, libraryId, branchId);
  const params: unknown[] = [libraryId];
  let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE'::public.admin_members_status_enum`;
  if (branchId) {
    params.push(branchId);
    where += ` AND m.branch_id = $${params.length}::uuid`;
  }
  const search = query.search?.trim();
  if (search) {
    params.push(`%${escapeLike(search)}%`);
    const idx = params.length;
    where += ` AND (LOWER(m.name) LIKE LOWER($${idx}) ESCAPE '\\' OR LOWER(COALESCE(m.member_code, '')) LIKE LOWER($${idx}) ESCAPE '\\')`;
  }
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(MANAGER_SEATS_MATRIX_MAX_CANDIDATES, Math.max(1, Number(query.limit ?? 100)));
  const countRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_members m WHERE ${where}`, params)) as Array<{ total: number | string }>;
  const rowParams = [...params, limit, (page - 1) * limit];
  const items = (await manager.query(
    `SELECT m.id, m.name, COALESCE(m.member_code, '') AS "smartId", m.phone, COALESCE(m.gender, '') AS gender,
            COALESCE(m.department, m.category, '') AS exam, COALESCE(sh.name, '') AS "preferredShift"
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.name ASC, m.id ASC
      LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
    rowParams,
  )) as SeatMatrixCandidateRow[];
  return { items, total: Number(countRows[0]?.total ?? items.length), page, limit };
}

export async function queryBranchShifts(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<SeatMatrixShiftRow[]> {
  if (branchId) await assertBranchBelongsToLibrary(manager, libraryId, branchId);
  const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
  const branchClause = branchId ? ' AND sh.branch_id = $2::uuid' : '';
  return (await manager.query(
    `SELECT sh.id, sh.name, sh.start_time AS "startTime", sh.end_time AS "endTime",
            CASE
              WHEN COALESCE(seat_cap.cnt, 0) > 0 THEN seat_cap.cnt
              WHEN COALESCE(sh.capacity, 0) > 0 THEN
                CASE
                  WHEN COALESCE(seat_cap.physical_cnt, 0) > 0 THEN LEAST(sh.capacity, seat_cap.physical_cnt)
                  ELSE sh.capacity
                END
              ELSE COALESCE(seat_cap.physical_cnt, 0)
            END AS capacity,
            (COALESCE(sh.capacity, 0) = 0) AS "capacityIsAuto",
            sh.active
       FROM public.admin_shifts sh
       LEFT JOIN LATERAL (
         SELECT COUNT(*) FILTER (WHERE st.shift_id = sh.id)::int AS cnt,
                COUNT(*)::int AS physical_cnt
           FROM public.admin_seats st
          WHERE st.library_id = sh.library_id AND st.branch_id = sh.branch_id
            AND (st.shift_id IS NULL OR st.shift_id = sh.id)
            AND st.deleted_at IS NULL
            AND st.status::text NOT IN ('MAINTENANCE', 'BROKEN')
       ) seat_cap ON true
      WHERE sh.library_id = $1::uuid AND sh.deleted_at IS NULL AND sh.active = true${branchClause}
      ORDER BY sh.start_time ASC, sh.name ASC, sh.id ASC
      LIMIT 100`,
    params,
  )) as SeatMatrixShiftRow[];
}

export async function querySeatHistoryPaged(
  manager: EntityManager,
  libraryId: string,
  seatId: string,
  branchId?: string,
  query: ManagerSeatsMatrixQueryDto = {},
): Promise<{ items: SeatMatrixHistoryItem[]; total: number; page: number; limit: number }> {
  if (branchId) await assertBranchBelongsToLibrary(manager, libraryId, branchId);
  const params: unknown[] = [libraryId, seatId];
  let where = `h.library_id = $1::uuid AND h.seat_id = $2::uuid AND h.deleted_at IS NULL`;
  if (branchId) {
    params.push(branchId);
    where += ` AND h.branch_id = $${params.length}::uuid`;
  }
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 25)));
  const countRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.manager_seat_allocation_history h WHERE ${where}`, params)) as Array<{ total: number | string }>;
  const rowParams = [...params, limit, (page - 1) * limit];
  const items = (await manager.query(
    `SELECT h.id,
            COALESCE(m.name, '') AS "studentName",
            COALESCE(m.member_code, '') AS "smartId",
            COALESCE(sh.name, '') AS "shiftName",
            h.occupied_from::text AS "occupiedFrom",
            h.occupied_till::text AS "occupiedTill",
            h.duration_days AS "durationDays",
            h.reason,
            h.status
       FROM public.manager_seat_allocation_history h
       LEFT JOIN public.admin_members m
         ON m.id = h.member_id AND m.library_id = h.library_id
       LEFT JOIN public.admin_shifts sh
         ON sh.id = h.shift_id AND sh.library_id = h.library_id
      WHERE ${where}
      ORDER BY h.occupied_from DESC, h.created_at DESC, h.id DESC
      LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
    rowParams,
  )) as SeatMatrixHistoryItem[];
  return { items, total: Number(countRows[0]?.total ?? items.length), page, limit };
}
