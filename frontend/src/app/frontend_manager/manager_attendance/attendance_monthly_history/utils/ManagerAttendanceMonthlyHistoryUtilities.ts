// RESPONSIBILITY: Pure monthly attendance summary lookup, month label formatting, and honest empty fallback (zero synthetic punch data).

import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_MONTH_REGEX } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import type {
  AttendanceMonthlyHistoryDayRecord,
  AttendanceMonthlyHistoryMonthStatus,
  Student,
  StudentMonthlyAttendanceSummary,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';

export type {
  AttendanceMonthlyHistoryDayRecord,
  AttendanceMonthlyHistoryMonthStatus,
  StudentMonthlyAttendanceSummary,
};

function parseYearMonth(monthKey: string): { year: number; monthIndex: number } | null {
  if (!MANAGER_ATTENDANCE_MONTHLY_HISTORY_MONTH_REGEX.test(monthKey)) return null;
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) {
    return null;
  }
  return { year, monthIndex };
}

export function formatMonthLabel(monthKey: string, locale: string = 'en'): string {
  const parsed = parseYearMonth(monthKey);
  if (!parsed) return monthKey;
  const safeLocale = locale.toLowerCase().startsWith('hi') ? 'hi-IN' : 'en-US';
  return new Date(parsed.year, parsed.monthIndex, 1).toLocaleDateString(safeLocale, {
    month: 'long',
    year: 'numeric',
  });
}

export function hasAuthoritativeMonthlySummary(student: Student, monthKey: string): boolean {
  return Boolean(student.monthlySummary && student.monthlySummary.month === monthKey);
}

/**
 * Returns the backend-supplied monthly summary when present for the requested month.
 * Never fabricates daily punches, statuses, study hours, or verification methods when absent.
 */
export function getStudentMonthlyAttendance(
  student: Student,
  monthKey: string,
  locale: string = 'en',
): StudentMonthlyAttendanceSummary {
  if (student.monthlySummary && student.monthlySummary.month === monthKey) {
    return student.monthlySummary;
  }

  const parsed = parseYearMonth(monthKey);
  const totalDays = parsed ? new Date(parsed.year, parsed.monthIndex + 1, 0).getDate() : 0;

  return {
    studentId: student.id,
    studentName: student.name,
    smartId: student.smartId,
    shift: student.shift,
    seat: student.seat ?? '',
    month: monthKey,
    monthLabel: formatMonthLabel(monthKey, locale),
    totalDays,
    totalWorkingDays: 0,
    presentDays: 0,
    absentDays: 0,
    lateDays: 0,
    holidayDays: 0,
    attendanceRate: 0,
    totalStudyHours: 0,
    dailyLogs: [],
  };
}
