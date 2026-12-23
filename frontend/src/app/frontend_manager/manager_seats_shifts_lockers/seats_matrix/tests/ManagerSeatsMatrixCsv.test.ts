import { sanitizeManagerSeatMatrixCsvCell } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixCsv';
import {
  formatMatrixLocalIsoDate,
  nextMatrixIdempotencyKey,
  resolveMatrixErrorKey,
  SeatsMatrixApiError,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixFormatting';
import { describe,expect,it } from 'vitest';

describe('ManagerSeatsMatrixCsv', () => {
  it('neutralizes spreadsheet formula prefixes, including leading whitespace/control characters', () => {
    for (const value of ['=1+1', '+cmd', '-1+2', '@SUM(A1:A2)', '  =1+1', '\t=1+1', '\uFEFF=1+1']) {
      expect(sanitizeManagerSeatMatrixCsvCell(value)).toMatch(/^"'/);
    }
  });
  it('preserves ordinary values and correctly escapes CSV quotes', () => {
    expect(sanitizeManagerSeatMatrixCsvCell('Ada Lovelace')).toBe('"Ada Lovelace"');
    expect(sanitizeManagerSeatMatrixCsvCell('O"Brien, Jr')).toBe('"O""Brien, Jr"');
    expect(sanitizeManagerSeatMatrixCsvCell('')).toBe('""');
  });
  it('formats local ISO dates, exposes typed API error fields, maps error keys, and reuses fp keys', () => {
    expect(formatMatrixLocalIsoDate(new Date(2026, 0, 5, 0, 15, 0))).toBe('2026-01-05');
    expect(formatMatrixLocalIsoDate(new Date(2026, 11, 21, 23, 55, 0))).toBe('2026-12-21');
    const err = new SeatsMatrixApiError('Conflict', 409, 'MANAGER.SEATS_MATRIX.CONFLICT');
    expect(err.statusCode).toBe(409);
    expect(err.errorCode).toBe('MANAGER.SEATS_MATRIX.CONFLICT');
    expect(resolveMatrixErrorKey(401, undefined)).toBe('UNAUTHORIZED');
    expect(resolveMatrixErrorKey(403, undefined)).toBe('FORBIDDEN');
    expect(resolveMatrixErrorKey(403, 'QUOTA.LIMIT.EXCEEDED')).toBe('QUOTA_EXCEEDED');
    expect(resolveMatrixErrorKey(403, 'QUOTA.SUBSCRIPTION.SUSPENDED')).toBe('SUBSCRIPTION_SUSPENDED');
    expect(resolveMatrixErrorKey(403, 'QUOTA.SUBSCRIPTION.EXPIRED')).toBe('SUBSCRIPTION_EXPIRED');
    expect(resolveMatrixErrorKey(404, undefined)).toBe('NOT_FOUND');
    expect(resolveMatrixErrorKey(409, undefined)).toBe('CONFLICT');
    expect(resolveMatrixErrorKey(429, undefined)).toBe('RATE_LIMITED');
    expect(resolveMatrixErrorKey(503, 'DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveMatrixErrorKey(400, 'BAD_REQUEST')).toBe('GENERIC_BODY');
    const ref: { current: { fp: string; key: string } | null } = { current: null };
    let seq = 0;
    const mint = () => `idem-${++seq}`;
    expect(nextMatrixIdempotencyKey(ref, 'fp-a', mint)).toBe('idem-1');
    expect(nextMatrixIdempotencyKey(ref, 'fp-a', mint)).toBe('idem-1');
    expect(nextMatrixIdempotencyKey(ref, 'fp-b', mint)).toBe('idem-2');
  });
});
