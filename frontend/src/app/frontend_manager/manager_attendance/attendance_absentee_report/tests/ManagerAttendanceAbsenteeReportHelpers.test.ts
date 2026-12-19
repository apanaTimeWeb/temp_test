import { escapeAbsenteeCsvCell } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportCsv';
import { resolveAbsenteeErrorKey } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportErrorHelpers';
import {
  buildSafeWhatsAppUrl,
  maskAbsenteePhone,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportPhone';
import { describe, expect, it } from 'vitest';

describe('ManagerAttendanceAbsenteeReport helpers', () => {
  it('neutralizes CSV formula injection inside quotes', () => {
    expect(escapeAbsenteeCsvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(escapeAbsenteeCsvCell('+91')).toBe('"\'+91"');
    expect(escapeAbsenteeCsvCell('-5')).toBe('"\'-5"');
    expect(escapeAbsenteeCsvCell('@SUM')).toBe('"\'@SUM"');
  });

  it('masks parent phone PII and guards invalid WhatsApp links', () => {
    expect(maskAbsenteePhone('9876543210')).toBe('••••••3210');
    expect(maskAbsenteePhone('')).toBe('—');
    expect(maskAbsenteePhone('123')).toBe('—');
    expect(buildSafeWhatsAppUrl('123', 'hi')).toBeNull();
    expect(buildSafeWhatsAppUrl('9876543210', 'Hello')).toBe('https://wa.me/919876543210?text=Hello');
  });

  it('maps statuses/errorCodes to safe localized keys', () => {
    expect(resolveAbsenteeErrorKey({ statusCode: 401 })).toBe('UNAUTHORIZED');
    expect(resolveAbsenteeErrorKey({ statusCode: 403 })).toBe('FORBIDDEN');
    expect(resolveAbsenteeErrorKey({ statusCode: 500 })).toBe('SERVER');
    expect(resolveAbsenteeErrorKey({ statusCode: 504 })).toBe('TIMEOUT');
    expect(resolveAbsenteeErrorKey({ errorCode: 'INVALID_RESPONSE_SCHEMA' })).toBe('INVALID_RESPONSE');
    expect(resolveAbsenteeErrorKey(new Error('raw leak'))).toBe('LOAD_FAILED');
  });
});
