// RESPONSIBILITY: Shift time-window overlap validator for Admin seat allocation matching Manager & Admission rules.
// FLOW: admin-seats-matrix-allocation.repository.ts -> assertMatrixSeatShiftAvailable -> PostgreSQL (admin_members, admin_shifts)

import { AdminSeatsMatrixConflictException } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';

import type { EntityManager } from 'typeorm';

function parseShiftMinutes(raw: string | null | undefined): number | null {
  const m = /^\s*(\d{1,2}):(\d{2})/.exec(String(raw ?? ''));
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59 ? hh * 60 + mm : null;
}

function shiftRangesOverlap(
  aStart: string | null | undefined,
  aEnd: string | null | undefined,
  bStart: string | null | undefined,
  bEnd: string | null | undefined,
): boolean {
  const s1 = parseShiftMinutes(aStart);
  const e1 = parseShiftMinutes(aEnd);
  const s2 = parseShiftMinutes(bStart);
  const e2 = parseShiftMinutes(bEnd);
  if (s1 === null || e1 === null || s2 === null || e2 === null) return false;
  const segs = (s: number, e: number): Array<[number, number]> => (e > s ? [[s, e]] : [[s, 1440], [0, e]]);
  for (const [x1, x2] of segs(s1, e1)) {
    for (const [y1, y2] of segs(s2, e2)) {
      if (x1 < y2 && y1 < x2) return true;
    }
  }
  return false;
}

function isFullDayShiftName(name?: string | null): boolean {
  return /\bfull[\s_-]*day\b/i.test(String(name ?? ''));
}

/** Rejects allocating a seat when an active occupant holds an identical, Full Day, or overlapping shift window. */
export async function assertMatrixSeatShiftAvailable(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  seatId: string,
  shiftId: string | null,
  excludeMemberId?: string | null,
): Promise<void> {
  const occRows = (await manager.query(
    `SELECT m.id::text AS id, m.shift_id::text AS shift_id,
            COALESCE(m.additional_shift_ids, ARRAY[]::uuid[])::text[] AS extra_ids,
            sh.name AS shift_name, sh.start_time, sh.end_time
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.seat_id = $3::uuid
        AND ($4::uuid IS NULL OR m.id <> $4::uuid)
        AND m.status = 'ACTIVE'::public.admin_members_status_enum AND m.deleted_at IS NULL`,
    [libraryId, branchId, seatId, excludeMemberId ?? null],
  )) as Array<{
    id: string;
    shift_id: string | null;
    extra_ids: string[] | null;
    shift_name: string | null;
    start_time?: string | null;
    end_time?: string | null;
  }>;
  if (occRows.length === 0) return;
  if (!shiftId) {
    throw new AdminSeatsMatrixConflictException(
      'Seat already has an active member assigned; select a non-overlapping shift to share this seat',
    );
  }
  const reqRows = (await manager.query(
    `SELECT name, start_time, end_time FROM public.admin_shifts
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, shiftId],
  )) as Array<{ name?: string; start_time?: string | null; end_time?: string | null }>;
  const reqShift = reqRows[0];
  const reqIsFullDay = isFullDayShiftName(reqShift?.name);
  const allOccShiftIds = Array.from(
    new Set(
      occRows.flatMap((occ) => [occ.shift_id, ...(occ.extra_ids ?? [])]).filter(Boolean) as string[],
    ),
  );
  const shiftMetaRows = allOccShiftIds.length > 0
    ? ((await manager.query(
        `SELECT id::text AS id, name, start_time, end_time FROM public.admin_shifts
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = ANY($3::uuid[]) AND deleted_at IS NULL`,
        [libraryId, branchId, allOccShiftIds],
      )) as Array<{ id: string; name?: string | null; start_time?: string | null; end_time?: string | null }>)
    : [];
  const shiftMetaMap = new Map(shiftMetaRows.map((s) => [s.id.toLowerCase(), s]));
  for (const occ of occRows) {
    const occIds = new Set([occ.shift_id, ...(occ.extra_ids ?? [])].filter(Boolean).map((x) => String(x).toLowerCase()));
    if (reqIsFullDay || occIds.has(shiftId.toLowerCase())) {
      throw new AdminSeatsMatrixConflictException('Seat is already occupied for the selected or overlapping shift');
    }
    for (const occShiftId of occIds) {
      const meta = shiftMetaMap.get(occShiftId);
      const occName = meta?.name ?? (occShiftId === occ.shift_id?.toLowerCase() ? occ.shift_name : null);
      const occStart = meta?.start_time ?? (occShiftId === occ.shift_id?.toLowerCase() ? occ.start_time : null);
      const occEnd = meta?.end_time ?? (occShiftId === occ.shift_id?.toLowerCase() ? occ.end_time : null);
      if (isFullDayShiftName(occName) || shiftRangesOverlap(reqShift?.start_time, reqShift?.end_time, occStart, occEnd)) {
        throw new AdminSeatsMatrixConflictException('Seat is already occupied for the selected or overlapping shift');
      }
    }
  }
}
