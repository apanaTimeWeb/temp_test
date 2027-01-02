import {
  escapeAbsenteeCsvCell,
  formatAbsenteeLocalIsoDate,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportCsv';
import {
  resolveAbsenteeErrorKey,
  resolveAbsenteeErrorMessage,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportErrorHelpers';
import {
  buildSafeWhatsAppUrl,
  maskAbsenteePhone,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportPhone';
import { describe, expect, it } from 'vitest';

describe('ManagerAttendanceAbsenteeReport helpers', () => {
  it('neutralizes CSV formula injection inside quotes (including leading whitespace)', () => {
    expect(escapeAbsenteeCsvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(escapeAbsenteeCsvCell('  =CMD()')).toBe('"\'  =CMD()"');
    expect(escapeAbsenteeCsvCell('+91')).toBe('"\'+91"');
    expect(escapeAbsenteeCsvCell('-5')).toBe('"\'-5"');
    expect(escapeAbsenteeCsvCell('@SUM')).toBe('"\'@SUM"');
  });

  it('formats local calendar ISO dates without UTC shift', () => {
    expect(formatAbsenteeLocalIsoDate(new Date(2026, 11, 21, 0, 5, 0))).toBe('2026-12-21');
    expect(formatAbsenteeLocalIsoDate(new Date(2026, 0, 9, 23, 55, 0))).toBe('2026-01-09');
  });

  it('masks parent phone PII and guards invalid WhatsApp links', () => {
    expect(maskAbsenteePhone('9876543210')).toBe('••••••3210');
    expect(maskAbsenteePhone('')).toBe('—');
    expect(maskAbsenteePhone('123')).toBe('—');
    expect(buildSafeWhatsAppUrl('123', 'hi')).toBeNull();
    expect(buildSafeWhatsAppUrl('9876543210', 'Hello')).toBe('https://wa.me/9876543210?text=Hello');
    expect(buildSafeWhatsAppUrl('9876543210', 'Hello', '91')).toBe('https://wa.me/919876543210?text=Hello');
    expect(buildSafeWhatsAppUrl('4155550100', 'Hello', '1')).toBe('https://wa.me/14155550100?text=Hello');
  });

  it('maps statuses/errorCodes (including domain & idempotency codes) to safe localized keys', () => {
    expect(resolveAbsenteeErrorKey({ statusCode: 400 })).toBe('VALIDATION');
    expect(resolveAbsenteeErrorKey({ statusCode: 401 })).toBe('UNAUTHORIZED');
    expect(resolveAbsenteeErrorKey({ statusCode: 403 })).toBe('FORBIDDEN');
    expect(resolveAbsenteeErrorKey({ statusCode: 500 })).toBe('SERVER');
    expect(resolveAbsenteeErrorKey({ statusCode: 504 })).toBe('TIMEOUT');
    expect(resolveAbsenteeErrorKey({ errorCode: 'ATTENDANCE.ABSENTEE.FORBIDDEN' })).toBe('FORBIDDEN');
    expect(resolveAbsenteeErrorKey({ errorCode: 'ATTENDANCE.ABSENTEE.NOT_FOUND' })).toBe('NOT_FOUND');
    expect(resolveAbsenteeErrorKey({ errorCode: 'ATTENDANCE.ABSENTEE.VALIDATION_FAILED' })).toBe('VALIDATION');
    expect(resolveAbsenteeErrorKey({ errorCode: 'ATTENDANCE.ABSENTEE.CONFLICT' })).toBe('CONFLICT');
    expect(resolveAbsenteeErrorKey({ errorCode: 'ATTENDANCE.ABSENTEE.DATABASE_UNAVAILABLE' })).toBe('NETWORK');
    expect(resolveAbsenteeErrorKey({ errorCode: 'ATTENDANCE.ABSENTEE.TRANSACTION_FAILED' })).toBe('SERVER');
    expect(resolveAbsenteeErrorKey({ errorCode: 'IDEMPOTENCY.KEY_CONFLICT' })).toBe('CONFLICT');
    expect(resolveAbsenteeErrorKey({ errorCode: 'IDEMPOTENCY.REQUEST_IN_PROGRESS' })).toBe('CONFLICT');
    expect(resolveAbsenteeErrorKey({ errorCode: 'IDEMPOTENCY.KEY_REQUIRED' })).toBe('VALIDATION');
    expect(resolveAbsenteeErrorKey({ errorCode: 'INVALID_RESPONSE_SCHEMA' })).toBe('INVALID_RESPONSE');
    expect(resolveAbsenteeErrorKey(new Error('raw leak'))).toBe('LOAD_FAILED');
  });

  it('preserves safe actionable 4xx backend messages while blocking 5xx, SQL, dotted codes, and raw Error leaks', () => {
    const tErrors = (key: string) => `ERR:${key}`;
    expect(
      resolveAbsenteeErrorMessage(
        {
          statusCode: 409,
          errorCode: 'ATTENDANCE.ABSENTEE.CONFLICT',
          message: 'Today attendance is already marked PRESENT/LATE; cannot overwrite with absentee/excused leave.',
        },
        tErrors,
      ),
    ).toBe('Today attendance is already marked PRESENT/LATE; cannot overwrite with absentee/excused leave.');
    expect(
      resolveAbsenteeErrorMessage(
        {
          statusCode: 403,
          errorCode: 'ATTENDANCE.ABSENTEE.FORBIDDEN',
          message: 'Requested branchId is outside JWT branch scope.',
        },
        tErrors,
      ),
    ).toBe('Requested branchId is outside JWT branch scope.');
    expect(
      resolveAbsenteeErrorMessage(
        { statusCode: 500, errorCode: 'ATTENDANCE.ABSENTEE.TRANSACTION_FAILED', message: 'SELECT * FROM admin_members' },
        tErrors,
      ),
    ).toBe('ERR:SERVER');
    expect(
      resolveAbsenteeErrorMessage(
        { statusCode: 409, errorCode: 'ATTENDANCE.ABSENTEE.CONFLICT', message: 'ATTENDANCE.ABSENTEE.CONFLICT' },
        tErrors,
      ),
    ).toBe('ERR:CONFLICT');
    expect(resolveAbsenteeErrorMessage(new Error('raw leak'), tErrors)).toBe('ERR:LOAD_FAILED');
  });
});
