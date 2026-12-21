import { sanitizeManagerSeatHistoryCsvCell } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/utils/ManagerSeatsHistoryCsv';
import {
  formatHistoryLocalIsoDate,
  resolveHistoryErrorKey,
  SeatsHistoryApiError,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/utils/ManagerSeatsHistoryFormatting';
import { describe,expect,it } from 'vitest';

describe('ManagerSeatsHistoryCsv', () => {
  it('neutralizes spreadsheet formula prefixes, including leading whitespace/control characters', () => {
    for (const value of ['=1+1', '+cmd', '-1+2', '@SUM(A1:A2)', '  =1+1', '\t=1+1', '\uFEFF=1+1']) {
      expect(sanitizeManagerSeatHistoryCsvCell(value)).toMatch(/^"'/);
    }
  });
  it('preserves ordinary values and correctly escapes CSV quotes', () => {
    expect(sanitizeManagerSeatHistoryCsvCell('Ada Lovelace')).toBe('"Ada Lovelace"');
    expect(sanitizeManagerSeatHistoryCsvCell('O"Brien, Jr')).toBe('"O""Brien, Jr"');
    expect(sanitizeManagerSeatHistoryCsvCell('')).toBe('""');
  });
  it('formats local ISO dates, exposes typed API error fields, and maps localized error keys', () => {
    expect(formatHistoryLocalIsoDate(new Date(2026, 0, 5, 0, 15, 0))).toBe('2026-01-05');
    expect(formatHistoryLocalIsoDate(new Date(2026, 11, 21, 23, 55, 0))).toBe('2026-12-21');
    const err = new SeatsHistoryApiError('Forbidden', 403, 'MANAGER.SEATS_HISTORY.FORBIDDEN');
    expect(err.statusCode).toBe(403);
    expect(err.errorCode).toBe('MANAGER.SEATS_HISTORY.FORBIDDEN');
    expect(resolveHistoryErrorKey(401, undefined)).toBe('UNAUTHORIZED');
    expect(resolveHistoryErrorKey(403, undefined)).toBe('FORBIDDEN');
    expect(resolveHistoryErrorKey(404, undefined)).toBe('NOT_FOUND');
    expect(resolveHistoryErrorKey(409, undefined)).toBe('CONFLICT');
    expect(resolveHistoryErrorKey(429, undefined)).toBe('RATE_LIMITED');
    expect(resolveHistoryErrorKey(503, 'DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveHistoryErrorKey(400, 'BAD_REQUEST')).toBe('GENERIC_BODY');
  });
});
