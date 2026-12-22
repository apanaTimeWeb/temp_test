// RESPONSIBILITY: Pure calendar aggregation mapper, EXCUSED status fix, UTC-safe weekday calculation, and CSV formula sanitizer (Rules 70, 71, 89).
// FLOW: repository | service -> ManagerAttendanceMonthlyHistoryMapper -> Domain / CSV

import {
  MANAGER_MONTHLY_HISTORY_DEFAULT_SEAT,
  MANAGER_MONTHLY_HISTORY_DEFAULT_SHIFT,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-constants/manager-attendance-monthly-history.constants.js';

import type {
  ManagerAttendanceMonthlyDayDomain,
  ManagerStudentMonthlyAttendanceDomain,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-domain/manager-attendance-monthly-history.domain.js';
import type {
  ManagerMonthlyHistoryLogRow,
  ManagerMonthlyHistoryMemberRow,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-types/manager-attendance-monthly-history.types.js';

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]/;
const HHMM_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;

/**
 * Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection (Rule 17/46).
 */
export function escapeCsvCell(raw: string): string {
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Maps live PG attendance enum values (`PRESENT`, `LATE`, `ABSENT`, `EXCUSED`, legacy `ON_LEAVE`) to monthly calendar states.
 */
export function mapMonthlyDayStatus(raw: string): 'present' | 'absent' | 'late' | 'holiday' {
  const norm = raw.trim().toUpperCase();
  if (norm === 'LATE') return 'late';
  if (norm === 'EXCUSED' || norm === 'ON_LEAVE') return 'holiday';
  if (norm === 'ABSENT') return 'absent';
  return 'present';
}

/**
 * Computes rounded positive study hours between strict HH:mm strings.
 */
export function computeStudyHours(inTime: string | null, outTime: string | null): number {
  if (!inTime || !outTime) return 0;
  const inMatch = HHMM_RE.exec(inTime.trim());
  const outMatch = HHMM_RE.exec(outTime.trim());
  if (!inMatch || !outMatch) return 0;
  const diff = (Number(outMatch[1]) * 60 + Number(outMatch[2]) - (Number(inMatch[1]) * 60 + Number(inMatch[2]))) / 60;
  return diff > 0 ? Math.round(diff * 10) / 10 : 0;
}

/**
 * Builds UTC-deterministic monthly attendance summary for one member.
 */
export function buildMemberMonthlySummary(
  member: ManagerMonthlyHistoryMemberRow,
  memberLogs: ReadonlyMap<string, ManagerMonthlyHistoryLogRow>,
  targetMonth: string,
  yearNum: number,
  monthNum: number,
  daysInMonth: number,
  monthLabel: string,
): ManagerStudentMonthlyAttendanceDomain {
  const dailyLogs: ManagerAttendanceMonthlyDayDomain[] = [];
  let presentDays = 0;
  let absentDays = 0;
  let lateDays = 0;
  let holidayDays = 0;
  let totalStudyHours = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${targetMonth}-${String(day).padStart(2, '0')}`;
    const dt = new Date(Date.UTC(yearNum, monthNum - 1, day));
    const dayOfWeek = dt.toLocaleString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const isSunday = dt.getUTCDay() === 0;
    const row = memberLogs.get(dateStr);

    if (row) {
      const st = mapMonthlyDayStatus(row.status);
      const hours = computeStudyHours(row.in_time, row.out_time);
      if (st === 'present') presentDays += 1;
      else if (st === 'late') lateDays += 1;
      else if (st === 'holiday') holidayDays += 1;
      else absentDays += 1;
      totalStudyHours += hours;

      dailyLogs.push({ dayNumber: day, dateStr, dayOfWeek, isSunday, status: st, inTime: row.in_time ?? '-', outTime: row.out_time ?? '-', studyHours: hours, verificationMethod: row.check_in_method ?? 'MANUAL' });
    } else if (isSunday) {
      holidayDays += 1;
      dailyLogs.push({ dayNumber: day, dateStr, dayOfWeek, isSunday: true, status: 'holiday', inTime: '-', outTime: '-', studyHours: 0, verificationMethod: '-' });
    }
  }

  const totalWorkingDays = Math.max(0, daysInMonth - holidayDays);
  const attendanceRate = totalWorkingDays > 0 ? Math.round(((presentDays + lateDays) / totalWorkingDays) * 100) : 0;

  return {
    studentId: member.id,
    studentName: member.name,
    smartId: member.member_code,
    shift: member.shift_name ?? MANAGER_MONTHLY_HISTORY_DEFAULT_SHIFT,
    seat: member.seat_code ?? MANAGER_MONTHLY_HISTORY_DEFAULT_SEAT,
    month: targetMonth,
    monthLabel,
    totalDays: daysInMonth,
    totalWorkingDays,
    presentDays,
    absentDays,
    lateDays,
    holidayDays,
    attendanceRate,
    totalStudyHours: Math.round(totalStudyHours * 10) / 10,
    dailyLogs,
  };
}
