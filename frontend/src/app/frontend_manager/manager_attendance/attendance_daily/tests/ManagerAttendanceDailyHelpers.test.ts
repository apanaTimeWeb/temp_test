import { escapeDailyAttendanceCsvCell } from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyCsv';
import { resolveDailyAttendanceErrorKey } from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyErrorHelpers';
import { describe, expect, it } from 'vitest';

describe('ManagerAttendanceDaily helpers', () => {
  it('neutralizes CSV formula injection inside quotes', () => {
    expect(escapeDailyAttendanceCsvCell('=CMD()')).toBe('"\'=CMD()"');
    expect(escapeDailyAttendanceCsvCell('+1')).toBe('"\'+1"');
    expect(escapeDailyAttendanceCsvCell('-2')).toBe('"\'-2"');
    expect(escapeDailyAttendanceCsvCell('@SUM')).toBe('"\'@SUM"');
  });

  it('maps HTTP statuses/errorCodes to safe localized keys', () => {
    expect(resolveDailyAttendanceErrorKey({ statusCode: 401 })).toBe('UNAUTHORIZED');
    expect(resolveDailyAttendanceErrorKey({ statusCode: 403 })).toBe('FORBIDDEN');
    expect(resolveDailyAttendanceErrorKey({ statusCode: 500 })).toBe('SERVER');
    expect(resolveDailyAttendanceErrorKey({ statusCode: 504 })).toBe('TIMEOUT');
    expect(resolveDailyAttendanceErrorKey({ errorCode: 'INVALID_RESPONSE_SCHEMA' })).toBe('INVALID_RESPONSE');
    expect(resolveDailyAttendanceErrorKey(new Error('raw leak'))).toBe('LOAD_FAILED');
  });
});
