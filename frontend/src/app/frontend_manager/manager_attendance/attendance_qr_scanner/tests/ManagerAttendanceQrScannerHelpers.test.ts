import {
  QrScannerRequestError,
  resolveQrScannerErrorKey,
  resolveQrScannerErrorMessage,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerErrorHelpers';
import {
  mapQrScanToRecentLog,
  parseEarlyShiftError,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerHelpers';
import { describe, expect, it } from 'vitest';

describe('ManagerAttendanceQrScanner Helpers', () => {
  it('parses structured early-shift JSON (pipe-safe) and legacy pipe conflict messages accurately', () => {
    const jsonParsed = parseEarlyShiftError(
      '[EARLY_SHIFT_JSON]{"studentName":"Rohan | Verma","smartId":"LIB-009","shiftName":"Morning | A","shiftWindow":"08:00 - 14:00","currentTimeStr":"06:00","hoursEarly":2}',
    );
    expect(jsonParsed).toEqual({
      studentName: 'Rohan | Verma',
      smartId: 'LIB-009',
      shiftName: 'Morning | A',
      shiftWindow: '08:00 - 14:00',
      currentTimeStr: '06:00',
      hoursEarly: 2,
    });
    const parsed = parseEarlyShiftError('[EARLY_SHIFT]|Vikas|LIB-005|Evening|18:00 - 22:00|08:30 AM|9.5');
    expect(parsed).toEqual({
      studentName: 'Vikas',
      smartId: 'LIB-005',
      shiftName: 'Evening',
      shiftWindow: '18:00 - 22:00',
      currentTimeStr: '08:30 AM',
      hoursEarly: 9.5,
    });
    expect(parseEarlyShiftError('Regular error message')).toBeNull();
  });

  it('never fabricates current clock time, student name, seat, or shift when absent', () => {
    const mapped = mapQrScanToRecentLog({ action: 'CHECK_IN', inTime: null, outTime: null });
    expect(mapped.time).toBe('');
    expect(mapped.studentName).toBe('');
    expect(mapped.seat).toBe('');
    expect(mapped.shift).toBe('');
    expect(mapped.overrideApplied).toBe(false);
  });

  it('maps HTTP status codes and domain/idempotency errorCodes to safe error keys', () => {
    expect(resolveQrScannerErrorKey(401)).toBe('UNAUTHORIZED');
    expect(resolveQrScannerErrorKey(403)).toBe('FORBIDDEN');
    expect(resolveQrScannerErrorKey(404)).toBe('NOT_FOUND');
    expect(resolveQrScannerErrorKey(409)).toBe('CONFLICT');
    expect(resolveQrScannerErrorKey(429)).toBe('RATE_LIMITED');
    expect(resolveQrScannerErrorKey(500)).toBe('SERVER_ERROR');
    expect(resolveQrScannerErrorKey(undefined, 'SCAN_FAILED', 'ATTENDANCE.QR_SCAN.FORBIDDEN')).toBe('FORBIDDEN');
    expect(resolveQrScannerErrorKey(undefined, 'SCAN_FAILED', 'ATTENDANCE.QR_SCAN.NOT_FOUND')).toBe('NOT_FOUND');
    expect(resolveQrScannerErrorKey(undefined, 'SCAN_FAILED', 'ATTENDANCE.QR_SCAN.CONFLICT')).toBe('CONFLICT');
    expect(resolveQrScannerErrorKey(undefined, 'SCAN_FAILED', 'ATTENDANCE.QR_SCAN.DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveQrScannerErrorKey(undefined, 'SCAN_FAILED', 'ATTENDANCE.QR_SCAN.TRANSACTION_FAILED')).toBe('SERVER_ERROR');
    expect(resolveQrScannerErrorKey(undefined, 'SCAN_FAILED', 'IDEMPOTENCY.KEY_CONFLICT')).toBe('CONFLICT');
    expect(resolveQrScannerErrorKey(undefined, 'SCAN_FAILED', 'IDEMPOTENCY.REQUEST_IN_PROGRESS')).toBe('CONFLICT');
    expect(resolveQrScannerErrorKey(400, 'RECENT_LOAD_FAILED', 'ATTENDANCE.QR_SCAN.VALIDATION_FAILED')).toBe('RECENT_LOAD_FAILED');
    expect(resolveQrScannerErrorKey(400, 'RECENT_LOAD_FAILED')).toBe('RECENT_LOAD_FAILED');
    const tErrors = (k: string) => `ERR:${k}`;
    expect(
      resolveQrScannerErrorMessage(
        new QrScannerRequestError(409, 'ATTENDANCE.QR_SCAN.CONFLICT', 'Member subscription has expired; renewal required before check-in.'),
        tErrors,
        'SCAN_FAILED',
      ),
    ).toBe('Member subscription has expired; renewal required before check-in.');
    expect(
      resolveQrScannerErrorMessage(
        new QrScannerRequestError(403, 'ATTENDANCE.QR_SCAN.FORBIDDEN', 'Valid kiosk override PIN is required to bypass early-shift restriction.'),
        tErrors,
        'SCAN_FAILED',
      ),
    ).toBe('Valid kiosk override PIN is required to bypass early-shift restriction.');
    expect(
      resolveQrScannerErrorMessage(
        new QrScannerRequestError(409, 'ATTENDANCE.QR_SCAN.CONFLICT', '[EARLY_SHIFT_JSON]{"smartId":"X"}'),
        tErrors,
        'SCAN_FAILED',
      ),
    ).toBe('ERR:CONFLICT');
    expect(
      resolveQrScannerErrorMessage(
        new QrScannerRequestError(500, 'ATTENDANCE.QR_SCAN.TRANSACTION_FAILED', 'SELECT * FROM admin_members'),
        tErrors,
        'SCAN_FAILED',
      ),
    ).toBe('ERR:SERVER_ERROR');
  });
});
