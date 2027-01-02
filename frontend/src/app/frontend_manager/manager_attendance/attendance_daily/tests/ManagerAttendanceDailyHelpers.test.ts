import { MANAGER_ATTENDANCE_DAILY_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_daily/constants/ManagerAttendanceDailyConstants';
import {
  escapeDailyAttendanceCsvCell,
  formatDailyLocalIsoDate,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyCsv';
import {
  resolveDailyAttendanceErrorKey,
  resolveDailyAttendanceErrorMessage,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyErrorHelpers';
import { describe, expect, it } from 'vitest';

describe('ManagerAttendanceDaily helpers', () => {
  it('aligns leave reason max width with backend DTO and PG varchar(255)', () => {
    expect(MANAGER_ATTENDANCE_DAILY_LIMITS.LEAVE_REASON_MAX).toBe(255);
  });

  it('neutralizes CSV formula injection inside quotes (including leading whitespace)', () => {
    expect(escapeDailyAttendanceCsvCell('=CMD()')).toBe('"\'=CMD()"');
    expect(escapeDailyAttendanceCsvCell('  =CMD()')).toBe('"\'  =CMD()"');
    expect(escapeDailyAttendanceCsvCell('+1')).toBe('"\'+1"');
    expect(escapeDailyAttendanceCsvCell('-2')).toBe('"\'-2"');
    expect(escapeDailyAttendanceCsvCell('@SUM')).toBe('"\'@SUM"');
  });

  it('formats local calendar ISO dates without UTC shift', () => {
    expect(formatDailyLocalIsoDate(new Date(2026, 11, 21, 0, 5, 0))).toBe('2026-12-21');
    expect(formatDailyLocalIsoDate(new Date(2026, 0, 9, 23, 55, 0))).toBe('2026-01-09');
  });

  it('maps HTTP statuses/errorCodes (including domain & idempotency codes) to safe localized keys', () => {
    expect(resolveDailyAttendanceErrorKey({ statusCode: 400 })).toBe('VALIDATION');
    expect(resolveDailyAttendanceErrorKey({ statusCode: 401 })).toBe('UNAUTHORIZED');
    expect(resolveDailyAttendanceErrorKey({ statusCode: 403 })).toBe('FORBIDDEN');
    expect(resolveDailyAttendanceErrorKey({ statusCode: 500 })).toBe('SERVER');
    expect(resolveDailyAttendanceErrorKey({ statusCode: 504 })).toBe('TIMEOUT');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'ATTENDANCE.DAILY.FORBIDDEN' })).toBe('FORBIDDEN');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'ATTENDANCE.DAILY.NOT_FOUND' })).toBe('NOT_FOUND');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'ATTENDANCE.DAILY.VALIDATION_FAILED' })).toBe('VALIDATION');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'ATTENDANCE.DAILY.CONFLICT' })).toBe('CONFLICT');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'ATTENDANCE.DAILY.DATABASE_UNAVAILABLE' })).toBe('NETWORK');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'ATTENDANCE.DAILY.TRANSACTION_FAILED' })).toBe('SERVER');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'IDEMPOTENCY.KEY_CONFLICT' })).toBe('CONFLICT');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'IDEMPOTENCY.REQUEST_IN_PROGRESS' })).toBe('CONFLICT');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'IDEMPOTENCY.KEY_REQUIRED' })).toBe('VALIDATION');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'INVALID_RESPONSE_SCHEMA' })).toBe('INVALID_RESPONSE');
    expect(resolveDailyAttendanceErrorKey(new Error('raw leak'))).toBe('LOAD_FAILED');
  });

  it('preserves safe actionable 4xx backend messages while blocking 5xx, SQL, dotted codes, and raw Error leaks', () => {
    const tErrors = (key: string) => `ERR:${key}`;
    expect(
      resolveDailyAttendanceErrorMessage(
        {
          statusCode: 409,
          errorCode: 'ATTENDANCE.DAILY.CONFLICT',
          message: 'Member subscription has expired; renewal required before check-in.',
        },
        tErrors,
      ),
    ).toBe('Member subscription has expired; renewal required before check-in.');
    expect(
      resolveDailyAttendanceErrorMessage(
        {
          statusCode: 400,
          errorCode: 'ATTENDANCE.DAILY.VALIDATION_FAILED',
          message: 'Cannot mark attendance for a future date',
        },
        tErrors,
      ),
    ).toBe('Cannot mark attendance for a future date');
    expect(
      resolveDailyAttendanceErrorMessage(
        {
          statusCode: 500,
          errorCode: 'ATTENDANCE.DAILY.TRANSACTION_FAILED',
          message: 'SELECT * FROM admin_members failed',
        },
        tErrors,
      ),
    ).toBe('ERR:SERVER');
    expect(
      resolveDailyAttendanceErrorMessage(
        {
          statusCode: 409,
          errorCode: 'ATTENDANCE.DAILY.CONFLICT',
          message: 'ATTENDANCE.DAILY.CONFLICT',
        },
        tErrors,
      ),
    ).toBe('ERR:CONFLICT');
    expect(
      resolveDailyAttendanceErrorMessage(
        {
          statusCode: 400,
          errorCode: 'ATTENDANCE.DAILY.VALIDATION_FAILED',
          message: 'duplicate key value violates unique constraint "idx_att"',
        },
        tErrors,
      ),
    ).toBe('ERR:VALIDATION');
    expect(resolveDailyAttendanceErrorMessage(new Error('raw internal leak'), tErrors)).toBe('ERR:LOAD_FAILED');
  });
});
