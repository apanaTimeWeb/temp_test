import { sanitizeManagerLockersCsvCell } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementCsv';
import {
  formatLockerLocalIsoDate,
  nextLockerIdempotencyKey,
  resolveLockerErrorKey,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementFormatting';
import { describe,expect,it } from 'vitest';

describe('ManagerLockersManagementCsv', () => {
  it('neutralizes spreadsheet formula prefixes, including leading whitespace/control characters', () => {
    for (const value of ['=1+1', '+cmd', '-1+2', '@SUM(A1:A2)', '  =1+1', '\t=1+1', '\uFEFF=1+1']) {
      expect(sanitizeManagerLockersCsvCell(value)).toMatch(/^"'/);
    }
  });
  it('preserves ordinary values and correctly escapes CSV quotes', () => {
    expect(sanitizeManagerLockersCsvCell('Ada Lovelace')).toBe('"Ada Lovelace"');
    expect(sanitizeManagerLockersCsvCell('O"Brien, Jr')).toBe('"O""Brien, Jr"');
    expect(sanitizeManagerLockersCsvCell('')).toBe('""');
  });
  it('formats local ISO dates, maps localized error keys, and reuses idempotency keys by fingerprint', () => {
    expect(formatLockerLocalIsoDate(new Date(2026, 0, 5, 0, 15, 0))).toBe('2026-01-05');
    expect(formatLockerLocalIsoDate(new Date(2026, 11, 21, 23, 55, 0))).toBe('2026-12-21');
    expect(resolveLockerErrorKey(401, undefined)).toBe('UNAUTHORIZED');
    expect(resolveLockerErrorKey(403, undefined)).toBe('FORBIDDEN');
    expect(resolveLockerErrorKey(403, 'QUOTA.LIMIT.EXCEEDED')).toBe('QUOTA_EXCEEDED');
    expect(resolveLockerErrorKey(403, 'QUOTA.SUBSCRIPTION.SUSPENDED')).toBe('SUBSCRIPTION_SUSPENDED');
    expect(resolveLockerErrorKey(403, 'QUOTA.SUBSCRIPTION.EXPIRED')).toBe('SUBSCRIPTION_EXPIRED');
    expect(resolveLockerErrorKey(404, undefined)).toBe('NOT_FOUND');
    expect(resolveLockerErrorKey(409, undefined)).toBe('CONFLICT');
    expect(resolveLockerErrorKey(429, undefined)).toBe('RATE_LIMITED');
    expect(resolveLockerErrorKey(503, 'DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveLockerErrorKey(400, 'BAD_REQUEST')).toBe('GENERIC_BODY');
    const ref: { current: { fp: string; key: string } | null } = { current: null };
    let seq = 0;
    const mint = () => `idem-${++seq}`;
    expect(nextLockerIdempotencyKey(ref, 'fp-1', mint)).toBe('idem-1');
    expect(nextLockerIdempotencyKey(ref, 'fp-1', mint)).toBe('idem-1');
    expect(nextLockerIdempotencyKey(ref, 'fp-2', mint)).toBe('idem-2');
  });
});
