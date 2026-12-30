// RESPONSIBILITY: Pure mapper, local-getter date formatter, and calendar validator for seat matrix cells.
// FLOW: repositories -> admin-seats-matrix.mapper.ts -> domain output

import { SEAT_MATRIX_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';

import type { AdminSeatsMatrixCellDomain } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';
import type { MatrixCellSqlRow } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-types/admin-seats-matrix.types.js';

/** Formats a PostgreSQL DATE value (Date or ISO string) without UTC shift. */
export function formatMatrixDateOnly(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

/** Validates strict YYYY-MM-DD calendar date (rejects e.g. 2026-02-29). */
export function isValidMatrixCalendarDate(val: string): boolean {
  if (!SEAT_MATRIX_ISO_DATE_RE.test(val)) return false;
  const [y, m, d] = val.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Maps a SQL seat matrix row into a typed cell domain object with occupancyStatus. */
export function mapMatrixCellRow(r: MatrixCellSqlRow, nowMs = Date.now()): AdminSeatsMatrixCellDomain {
  const validFrom = formatMatrixDateOnly(r.valid_from);
  const expiryDate = formatMatrixDateOnly(r.expiry_date);
  let occupancyStatus: AdminSeatsMatrixCellDomain['occupancyStatus'] = 'free';
  if (r.hardware_status === 'MAINTENANCE' || r.hardware_status === 'BROKEN') {
    occupancyStatus = 'maintenance';
  } else if (r.hardware_status === 'EXPIRING') {
    occupancyStatus = 'expiring';
  } else if (r.student_name || r.hardware_status === 'OCCUPIED') {
    const expMs = expiryDate ? Date.parse(`${expiryDate}T23:59:59Z`) : NaN;
    occupancyStatus = Number.isFinite(expMs)
      ? (expMs < nowMs ? 'expired' : expMs - nowMs <= 7 * 86400_000 ? 'expiring' : 'occupied')
      : 'occupied';
  }
  const rawAllocs = r.shift_allocations && typeof r.shift_allocations === 'object' ? r.shift_allocations : null;
  let shiftAllocations: AdminSeatsMatrixCellDomain['shiftAllocations'];
  if (rawAllocs) {
    const mapped: Record<string, NonNullable<AdminSeatsMatrixCellDomain['shiftAllocations']>[string]> = {};
    for (const [key, v] of Object.entries(rawAllocs)) {
      if (!v || typeof v !== 'object') continue;
      const aExp = formatMatrixDateOnly(v.expiryDate);
      const aMs = aExp ? Date.parse(`${aExp}T23:59:59Z`) : NaN;
      const aStatus: 'occupied' | 'expiring' | 'expired' = Number.isFinite(aMs)
        ? (aMs < nowMs ? 'expired' : aMs - nowMs <= 7 * 86400_000 ? 'expiring' : 'occupied')
        : 'occupied';
      mapped[key] = {
        studentName: v.studentName ?? null,
        memberCode: v.memberCode ?? null,
        phone: v.phone ?? null,
        shiftId: v.shiftId ?? null,
        shiftName: v.shiftName ?? key,
        planName: v.planName ?? null,
        lockerCode: v.lockerCode ?? null,
        validFrom: formatMatrixDateOnly(v.validFrom),
        expiryDate: aExp,
        occupancyStatus: aStatus,
      };
    }
    if (Object.keys(mapped).length > 0) shiftAllocations = mapped;
  }
  return {
    id: r.id,
    seatCode: r.seat_code,
    zoneLabel: r.zone_label,
    shiftId: r.shift_id,
    branchId: r.branch_id,
    branchName: r.branch_name ?? null,
    hardwareStatus: r.hardware_status,
    occupancyStatus,
    studentName: r.student_name,
    memberCode: r.member_code,
    phone: r.phone ?? null,
    shiftName: r.shift_name,
    planName: r.plan_name ?? null,
    lockerCode: r.locker_code ?? null,
    validFrom,
    expiryDate,
    ...(shiftAllocations ? { shiftAllocations } : {}),
  };
}
