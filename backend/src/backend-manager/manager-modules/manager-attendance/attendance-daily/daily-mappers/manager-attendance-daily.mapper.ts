// RESPONSIBILITY: Pure row-to-domain mapper and CSV injection sanitizer for manager daily attendance (Rules 70, 89).
// FLOW: read/write repositories | service -> ManagerAttendanceDailyMapper -> Domain / CSV

import {
  MANAGER_ATTENDANCE_DAILY_DEFAULT_SEAT,
  MANAGER_ATTENDANCE_DAILY_DEFAULT_SHIFT,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';

import type { ManagerAttendanceDailyRecordDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-domain/manager-attendance-daily.domain.js';
import type { ManagerAttendanceDailyDbRow } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-types/manager-attendance-daily.types.js';

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]/;

/**
 * Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection (Rule 17/46).
 */
export function escapeCsvCell(raw: string): string {
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Pure mapper converting DB rows into ManagerAttendanceDailyRecordDomain.
 */
export class ManagerAttendanceDailyMapper {
  static toDomain(row: ManagerAttendanceDailyDbRow): ManagerAttendanceDailyRecordDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
      memberId: row.member_id,
      smartId: row.member_code,
      studentName: row.student_name,
      shift: row.shift_name ?? MANAGER_ATTENDANCE_DAILY_DEFAULT_SHIFT,
      shiftEnd: row.shift_end ?? null,
      seat: row.seat_code ?? MANAGER_ATTENDANCE_DAILY_DEFAULT_SEAT,
      attendanceDate: row.attendance_date,
      status: row.status,
      inTime: row.in_time ?? null,
      outTime: row.out_time ?? null,
      checkInMethod: row.check_in_method ?? null,
      isOverstay: Boolean(row.is_overstay),
      overstayMinutes: Number(row.overstay_minutes ?? 0),
      excused: Boolean(row.excused),
      leaveReason: row.leave_reason ?? null,
      phone: row.phone ?? null,
      consecutiveAbsentDays: Number(row.consecutive_absent_days ?? 0),
      isTurnoverVerified: Boolean(row.turnover_verified_at),
      turnoverVerifiedAt: row.turnover_verified_at ?? null,
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
