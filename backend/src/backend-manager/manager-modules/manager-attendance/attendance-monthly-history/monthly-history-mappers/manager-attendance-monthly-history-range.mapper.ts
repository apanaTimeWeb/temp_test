// RESPONSIBILITY: Pure UTC date-range aggregation mapper for custom cross-month attendance windows (<= 93 days, keeps main mapper <= 120L).
// FLOW: manager-attendance-monthly-history.repository -> buildMemberDateRangeSummary -> Domain

import { MANAGER_MONTHLY_HISTORY_DEFAULT_SEAT, MANAGER_MONTHLY_HISTORY_DEFAULT_SHIFT } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-constants/manager-attendance-monthly-history.constants.js';
import { computeStudyMinutes, mapMonthlyDayStatus } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history.mapper.js';

import type { ManagerAttendanceMonthlyDayDomain, ManagerStudentMonthlyAttendanceDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-domain/manager-attendance-monthly-history.domain.js';
import type { ManagerMonthlyHistoryLogRow, ManagerMonthlyHistoryMemberRow } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-types/manager-attendance-monthly-history.types.js';

/** Builds UTC-deterministic summary across an arbitrary inclusive date range (supports cross-month windows, capped at 93 days). */
export function buildMemberDateRangeSummary(
  member: ManagerMonthlyHistoryMemberRow,
  memberLogs: ReadonlyMap<string, ManagerMonthlyHistoryLogRow>,
  startDate: string,
  endDate: string,
  businessDate?: string,
  holidayDates?: ReadonlySet<string>,
): ManagerStudentMonthlyAttendanceDomain {
  const dailyLogs: ManagerAttendanceMonthlyDayDomain[] = [];
  let presentDays = 0; let absentDays = 0; let lateDays = 0; let holidayDays = 0; let leaveDays = 0;
  let totalStudyMinutes = 0; let eligibleWorkingDays = 0; let totalDays = 0;
  const startDt = new Date(`${startDate}T00:00:00Z`);
  const endDt = new Date(`${endDate}T00:00:00Z`);
  const joinDateOnly = member.join_date?.slice(0, 10);
  const effectiveJoin = joinDateOnly && /^\d{4}-\d{2}-\d{2}$/.test(joinDateOnly) ? joinDateOnly : null;
  for (let cur = new Date(startDt.getTime()); cur.getTime() <= endDt.getTime() && totalDays < 93; cur.setUTCDate(cur.getUTCDate() + 1)) {
    totalDays += 1;
    const dateStr = cur.toISOString().slice(0, 10);
    const dayNumber = cur.getUTCDate();
    const dayOfWeek = cur.toLocaleString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const isSunday = cur.getUTCDay() === 0;
    const isOffDay = isSunday || Boolean(holidayDates?.has(dateStr));
    const isEligibleDay = (!effectiveJoin || dateStr >= effectiveJoin) && (!businessDate || dateStr <= businessDate);
    const row = memberLogs.get(dateStr);
    if (row) {
      const st = mapMonthlyDayStatus(row.status);
      const mins = computeStudyMinutes(row.in_time, row.out_time);
      if (st === 'present') { presentDays += 1; eligibleWorkingDays += 1; }
      else if (st === 'late') { lateDays += 1; eligibleWorkingDays += 1; }
      else if (st === 'leave') { leaveDays += 1; }
      else if (st === 'holiday') { holidayDays += 1; }
      else { absentDays += 1; if (isEligibleDay && !isOffDay) eligibleWorkingDays += 1; }
      totalStudyMinutes += mins;
      dailyLogs.push({ dayNumber, dateStr, dayOfWeek, isSunday, status: st, inTime: row.in_time ?? '-', outTime: row.out_time ?? '-', studyHours: mins > 0 ? Math.round((mins / 60) * 10) / 10 : 0, verificationMethod: row.check_in_method ?? 'MANUAL' });
    } else if (isOffDay) {
      if (isEligibleDay) holidayDays += 1;
      dailyLogs.push({ dayNumber, dateStr, dayOfWeek, isSunday, status: 'holiday', inTime: '-', outTime: '-', studyHours: 0, verificationMethod: '-' });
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
    month: `${startDate}..${endDate}`,
    monthLabel: `${startDate} – ${endDate}`,
    totalDays, totalWorkingDays, presentDays, absentDays, lateDays, holidayDays, leaveDays,
    attendanceRate: totalWorkingDays > 0 ? Math.min(100, Math.round(((presentDays + lateDays) / totalWorkingDays) * 100)) : 0,
    totalStudyHours: Math.round((totalStudyMinutes / 60) * 10) / 10, dailyLogs,
  };
}
