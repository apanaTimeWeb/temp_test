// RESPONSIBILITY: Pure calendar aggregation mapper with night-shift hours, elapsed working-days denominator, distinct leave status, integer-minute study sum, and CSV safety (U27-B01..B03, B07).
// FLOW: repository | service -> ManagerAttendanceMonthlyHistoryMapper -> Domain / CSV

import { MANAGER_MONTHLY_HISTORY_DEFAULT_SEAT, MANAGER_MONTHLY_HISTORY_DEFAULT_SHIFT } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-constants/manager-attendance-monthly-history.constants.js';
import type { ManagerAttendanceMonthlyDayDomain, ManagerStudentMonthlyAttendanceDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-domain/manager-attendance-monthly-history.domain.js';
import type { ManagerMonthlyHistoryLogRow, ManagerMonthlyHistoryMemberRow } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-types/manager-attendance-monthly-history.types.js';

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]/;
const HHMM_RE = /^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/;

export function escapeCsvCell(raw: string): string {
  return `"${(CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw).replace(/"/g, '""')}"`;
}

/** Maps live PG attendance enum values to distinct monthly states (`EXCUSED`/`ON_LEAVE` -> `'leave'`, never `'holiday'`). */
export function mapMonthlyDayStatus(raw: string): 'present' | 'absent' | 'late' | 'holiday' | 'leave' {
  const norm = raw.trim().toUpperCase();
  if (norm === 'LATE') return 'late';
  if (norm === 'EXCUSED' || norm === 'ON_LEAVE') return 'leave';
  if (norm === 'ABSENT') return 'absent';
  if (norm === 'HOLIDAY') return 'holiday';
  return 'present';
}

/** Computes study duration in integer minutes between HH:mm strings, handling overnight shifts (`out < in` => `+1440m`). */
export function computeStudyMinutes(inTime: string | null, outTime: string | null): number {
  if (!inTime || !outTime) return 0;
  const inMatch = HHMM_RE.exec(inTime.trim());
  const outMatch = HHMM_RE.exec(outTime.trim());
  if (!inMatch || !outMatch) return 0;
  const inMin = Number(inMatch[1]) * 60 + Number(inMatch[2]);
  const outMin = Number(outMatch[1]) * 60 + Number(outMatch[2]);
  return outMin === inMin ? 0 : outMin > inMin ? outMin - inMin : 1440 - inMin + outMin;
}

export function computeStudyHours(inTime: string | null, outTime: string | null): number {
  const mins = computeStudyMinutes(inTime, outTime);
  return mins > 0 ? Math.round((mins / 60) * 10) / 10 : 0;
}

/** Builds UTC-deterministic monthly summary with elapsed-day denominator capped at `businessDate` for the current month. */
export function buildMemberMonthlySummary(
  member: ManagerMonthlyHistoryMemberRow,
  memberLogs: ReadonlyMap<string, ManagerMonthlyHistoryLogRow>,
  targetMonth: string, yearNum: number, monthNum: number, daysInMonth: number,
  monthLabel: string, businessDate?: string, holidayDates?: ReadonlySet<string>,
): ManagerStudentMonthlyAttendanceDomain {
  const dailyLogs: ManagerAttendanceMonthlyDayDomain[] = [];
  let presentDays = 0; let absentDays = 0; let lateDays = 0; let holidayDays = 0; let leaveDays = 0;
  let totalStudyMinutes = 0; let eligibleWorkingDays = 0;
  const refMonth = businessDate?.slice(0, 7);
  const elapsedDays = refMonth && targetMonth === refMonth ? Math.min(daysInMonth, Math.max(0, Number(businessDate!.slice(8, 10)))) : refMonth && targetMonth > refMonth ? 0 : daysInMonth;
  const joinDateOnly = member.join_date?.slice(0, 10);
  const monthStartStr = `${targetMonth}-01`;
  const monthEndStr = `${targetMonth}-${String(daysInMonth).padStart(2, '0')}`;
  const effectiveStartDay =
    joinDateOnly && /^\d{4}-\d{2}-\d{2}$/.test(joinDateOnly)
      ? joinDateOnly > monthEndStr
        ? daysInMonth + 1
        : joinDateOnly >= monthStartStr
          ? Number(joinDateOnly.slice(8, 10))
          : 1
      : 1;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${targetMonth}-${String(day).padStart(2, '0')}`;
    const dt = new Date(Date.UTC(yearNum, monthNum - 1, day));
    const dayOfWeek = dt.toLocaleString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const isOffDay = dt.getUTCDay() === 0 || Boolean(holidayDates?.has(dateStr));
    const isEligibleDay = day >= effectiveStartDay && day <= elapsedDays;
    const row = memberLogs.get(dateStr);
    if (row) {
      const st = mapMonthlyDayStatus(row.status);
      const mins = computeStudyMinutes(row.in_time, row.out_time);
      if (st === 'present') {
        presentDays += 1;
        if (isEligibleDay) eligibleWorkingDays += 1;
      } else if (st === 'late') {
        lateDays += 1;
        if (isEligibleDay) eligibleWorkingDays += 1;
      } else if (st === 'leave') {
        leaveDays += 1;
      } else if (st === 'holiday') {
        holidayDays += 1;
      } else {
        absentDays += 1;
        if (isEligibleDay && !isOffDay) eligibleWorkingDays += 1;
      }
      totalStudyMinutes += mins;
      dailyLogs.push({ dayNumber: day, dateStr, dayOfWeek, isSunday: dt.getUTCDay() === 0, status: st, inTime: row.in_time ?? '-', outTime: row.out_time ?? '-', studyHours: mins > 0 ? Math.round((mins / 60) * 10) / 10 : 0, verificationMethod: row.check_in_method ?? 'MANUAL' });
    } else if (isOffDay) {
      if (isEligibleDay) holidayDays += 1;
      dailyLogs.push({ dayNumber: day, dateStr, dayOfWeek, isSunday: dt.getUTCDay() === 0, status: 'holiday', inTime: '-', outTime: '-', studyHours: 0, verificationMethod: '-' });
    } else if (isEligibleDay) {
      eligibleWorkingDays += 1;
    }
  }
  const totalWorkingDays = Math.max(0, eligibleWorkingDays);
  return {
    studentId: member.id, studentName: member.name, smartId: member.member_code,
    ...(member.member_status ? { memberStatus: member.member_status.toUpperCase() } : {}),
    shift: member.shift_name ?? MANAGER_MONTHLY_HISTORY_DEFAULT_SHIFT,
    seat: member.seat_code ?? MANAGER_MONTHLY_HISTORY_DEFAULT_SEAT,
    month: targetMonth, monthLabel, totalDays: daysInMonth, totalWorkingDays,
    presentDays, absentDays, lateDays, holidayDays, leaveDays,
    attendanceRate: totalWorkingDays > 0 ? Math.min(100, Math.round(((presentDays + lateDays) / totalWorkingDays) * 100)) : 0,
    totalStudyHours: Math.round((totalStudyMinutes / 60) * 10) / 10, dailyLogs,
  };
}
