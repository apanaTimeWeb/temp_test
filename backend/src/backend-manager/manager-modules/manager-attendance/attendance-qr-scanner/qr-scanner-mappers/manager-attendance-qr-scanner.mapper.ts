// RESPONSIBILITY: Pure row mapper and shift-time parser for manager QR attendance scanner (Rules 70, 89).
// FLOW: repositories -> manager-attendance-qr-scanner.mapper.ts -> ManagerQrScanResultDomain

import {
  MANAGER_QR_SCANNER_DEFAULT_SEAT,
  MANAGER_QR_SCANNER_DEFAULT_SHIFT,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';

import type { ManagerQrScanResultDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-domain/manager-attendance-qr-scanner.domain.js';
import type { ManagerQrScanDbRow } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-types/manager-attendance-qr-scanner.types.js';

/**
 * Parses 12-hour (`08:00 AM`) or 24-hour (`08:00`) shift strings into minutes since midnight.
 */
export function parseShiftMinutes(timeStr: string | null | undefined): number | null {
  if (!timeStr) return null;
  const trimmed = timeStr.trim();
  const amPmMatch = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed);
  if (amPmMatch) {
    let hours = Number(amPmMatch[1]);
    const mins = Number(amPmMatch[2]);
    if (hours < 1 || hours > 12 || mins < 0 || mins > 59) return null;
    const meridiem = amPmMatch[3].toUpperCase();
    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    return hours * 60 + mins;
  }
  const h24Match = /^(\d{1,2}):(\d{2})/.exec(trimmed);
  if (!h24Match) return null;
  const hours = Number(h24Match[1]);
  const mins = Number(h24Match[2]);
  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;
  return hours * 60 + mins;
}

/**
 * Computes minutes early before shift start, correctly handling overnight shifts crossing midnight (U26-B06).
 * Returns `0` when within grace period or currently inside an active daytime/overnight shift.
 */
export function computeEarlyShiftMinutes(
  currentMinutes: number,
  shiftStartTime: string | null | undefined,
  shiftEndTime: string | null | undefined,
  graceMinutes: number,
): number {
  const startMin = parseShiftMinutes(shiftStartTime);
  if (startMin === null) return 0;
  const endMin = parseShiftMinutes(shiftEndTime);
  const isOvernight = endMin !== null && endMin <= startMin;
  if (isOvernight) {
    // Active overnight window spans [startMin - grace, 1440) U [0, endMin]
    if (currentMinutes >= startMin - graceMinutes || currentMinutes <= endMin) return 0;
    return startMin - currentMinutes;
  }
  if (currentMinutes >= startMin - graceMinutes) return 0;
  return startMin - currentMinutes;
}

/**
 * Evaluates whether a QR check-in is LATE (> lateGraceMinutes past shift start) inside an active shift window.
 */
export function resolveQrCheckInStatus(
  currentMinutes: number,
  shiftStartTime: string | null | undefined,
  shiftEndTime: string | null | undefined,
  lateGraceMinutes = 15,
): 'PRESENT' | 'LATE' {
  const startMin = parseShiftMinutes(shiftStartTime);
  if (startMin === null) return 'PRESENT';
  const endMin = parseShiftMinutes(shiftEndTime);
  const isOvernight = endMin !== null && endMin <= startMin;
  if (isOvernight) {
    const afterStartSameDay = currentMinutes > startMin + lateGraceMinutes;
    const earlyMorningInShift = endMin !== null && currentMinutes <= endMin;
    return afterStartSameDay || earlyMorningInShift ? 'LATE' : 'PRESENT';
  }
  if (currentMinutes > startMin + lateGraceMinutes) return 'LATE';
  return 'PRESENT';
}

/**
 * Computes real overstay status and minutes at QR check-out relative to shift end time (overnight-safe).
 */
export function computeQrCheckoutOverstay(
  currentMinutes: number,
  shiftStartTime: string | null | undefined,
  shiftEndTime: string | null | undefined,
): { isOverstay: boolean; overstayMinutes: number } {
  const endMin = parseShiftMinutes(shiftEndTime);
  if (endMin === null) return { isOverstay: false, overstayMinutes: 0 };
  const startMin = parseShiftMinutes(shiftStartTime);
  const isOvernight = startMin !== null && endMin <= startMin;
  if (isOvernight) {
    if (startMin !== null && currentMinutes >= startMin) return { isOverstay: false, overstayMinutes: 0 };
    if (currentMinutes > endMin) {
      // Midpoint guard: evening check-out near shift start belongs to the upcoming overnight shift, not previous morning overstay.
      if (startMin !== null && currentMinutes >= endMin + Math.floor((startMin - endMin) / 2)) {
        return { isOverstay: false, overstayMinutes: 0 };
      }
      return { isOverstay: true, overstayMinutes: currentMinutes - endMin };
    }
    return { isOverstay: false, overstayMinutes: 0 };
  }
  if (currentMinutes > endMin) {
    return { isOverstay: true, overstayMinutes: currentMinutes - endMin };
  }
  return { isOverstay: false, overstayMinutes: 0 };
}

/**
 * Pure mapper converting DB scan rows into ManagerQrScanResultDomain with accurate CHECK_IN/CHECK_OUT action derivation.
 */
export class ManagerAttendanceQrScannerMapper {
  static toDomain(row: ManagerQrScanDbRow): ManagerQrScanResultDomain {
    const checkedOut = Boolean(row.out_time && row.out_time.trim() !== '' && row.out_time.trim() !== '—');
    return {
      id: row.id,
      memberId: row.member_id,
      smartId: row.member_code,
      studentName: row.student_name,
      shift: row.shift_name ?? MANAGER_QR_SCANNER_DEFAULT_SHIFT,
      shiftWindow:
        row.shift_start_time && row.shift_end_time ? `${row.shift_start_time} - ${row.shift_end_time}` : null,
      seat: row.seat_code ?? MANAGER_QR_SCANNER_DEFAULT_SEAT,
      attendanceDate: row.attendance_date,
      action: checkedOut ? 'CHECK_OUT' : 'CHECK_IN',
      status: checkedOut ? 'CHECKED_OUT' : 'CHECKED_IN',
      inTime: row.in_time ?? null,
      outTime: row.out_time ?? null,
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
