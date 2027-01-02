import { buildMonthOptionIds, getCurrentMonthId } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import {
  escapeMonthlyCsvCell,
  sanitizeCsvFilename,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryCsv';
import {
  MonthlyHistoryRequestError,
  resolveMonthlyHistoryErrorKey,
  resolveMonthlyHistoryErrorMessage,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryErrorHelpers';
import {
  formatMonthLabel,
  getStudentMonthlyAttendance,
  hasAuthoritativeMonthlySummary,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryUtilities';
import { describe, expect, it } from 'vitest';

describe('ManagerAttendanceMonthlyHistory Helpers', () => {
  it('neutralizes CSV formula injection (including leading whitespace) and sanitizes filenames', () => {
    expect(escapeMonthlyCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeMonthlyCsvCell('  =CMD()')).toBe('"\'  =CMD()"');
    expect(escapeMonthlyCsvCell('+cmd')).toBe('"\'+cmd"');
    expect(escapeMonthlyCsvCell('normal "value"')).toBe('"normal ""value"""');
    expect(sanitizeCsvFilename('../report:2026/11', 'fallback.csv')).toBe('_report_2026_11.csv');
    expect(sanitizeCsvFilename('export.csv', 'fallback.csv')).toBe('export.csv');
  });

  it('builds dynamic rolling month ids and labels', () => {
    const ref = new Date(2026, 11, 15);
    expect(getCurrentMonthId(ref)).toBe('2026-12');
    expect(buildMonthOptionIds(ref, 3)).toEqual(['2026-12', '2026-11', '2026-10']);
    expect(formatMonthLabel('2026-11', 'en')).toContain('2026');
  });

  it('maps HTTP status codes and domain errorCodes to safe error keys', () => {
    expect(resolveMonthlyHistoryErrorKey(401)).toBe('UNAUTHORIZED');
    expect(resolveMonthlyHistoryErrorKey(403)).toBe('FORBIDDEN');
    expect(resolveMonthlyHistoryErrorKey(404)).toBe('NOT_FOUND');
    expect(resolveMonthlyHistoryErrorKey(429)).toBe('RATE_LIMITED');
    expect(resolveMonthlyHistoryErrorKey(500)).toBe('SERVER_ERROR');
    expect(resolveMonthlyHistoryErrorKey(503)).toBe('SERVER_ERROR');
    expect(resolveMonthlyHistoryErrorKey(undefined, 'LOAD_FAILED', 'ATTENDANCE.MONTHLY_HISTORY.FORBIDDEN')).toBe('FORBIDDEN');
    expect(resolveMonthlyHistoryErrorKey(undefined, 'LOAD_FAILED', 'ATTENDANCE.MONTHLY_HISTORY.NOT_FOUND')).toBe('NOT_FOUND');
    expect(resolveMonthlyHistoryErrorKey(undefined, 'LOAD_FAILED', 'ATTENDANCE.MONTHLY_HISTORY.DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveMonthlyHistoryErrorKey(undefined, 'LOAD_FAILED', 'ATTENDANCE.MONTHLY_HISTORY.TRANSACTION_FAILED')).toBe('SERVER_ERROR');
    expect(resolveMonthlyHistoryErrorKey(400, 'EXPORT_FAILED', 'ATTENDANCE.MONTHLY_HISTORY.VALIDATION_FAILED')).toBe('EXPORT_FAILED');
    expect(resolveMonthlyHistoryErrorKey(400, 'EXPORT_FAILED')).toBe('EXPORT_FAILED');
    const tErrors = (k: string) => `ERR:${k}`;
    expect(
      resolveMonthlyHistoryErrorMessage(
        new MonthlyHistoryRequestError(400, 'ATTENDANCE.MONTHLY_HISTORY.VALIDATION_FAILED', 'Custom date range cannot exceed 93 days'),
        tErrors,
        'LOAD_FAILED',
      ),
    ).toBe('Custom date range cannot exceed 93 days');
    expect(
      resolveMonthlyHistoryErrorMessage(
        new MonthlyHistoryRequestError(403, 'ATTENDANCE.MONTHLY_HISTORY.FORBIDDEN', 'Requested branchId is outside JWT branch scope.'),
        tErrors,
        'LOAD_FAILED',
      ),
    ).toBe('Requested branchId is outside JWT branch scope.');
    expect(
      resolveMonthlyHistoryErrorMessage(
        new MonthlyHistoryRequestError(500, 'ATTENDANCE.MONTHLY_HISTORY.TRANSACTION_FAILED', 'SELECT * FROM admin_members'),
        tErrors,
        'LOAD_FAILED',
      ),
    ).toBe('ERR:SERVER_ERROR');
  });

  it('reports authoritative summary availability accurately without fake data', () => {
    const student = {
      id: 'mem-1',
      smartId: 'SL-100',
      name: 'Test Member',
      initials: 'TM',
      shift: 'Morning',
      consecutiveAbsent: 2,
      status: null,
      inTime: '',
      outTime: '',
    };
    expect(hasAuthoritativeMonthlySummary(student, '2026-12')).toBe(false);
    const fallback = getStudentMonthlyAttendance(student, '2026-12', 'en');
    expect(fallback.dailyLogs).toHaveLength(0);
    expect(fallback.presentDays).toBe(0);
    expect(fallback.totalStudyHours).toBe(0);
  });
});
