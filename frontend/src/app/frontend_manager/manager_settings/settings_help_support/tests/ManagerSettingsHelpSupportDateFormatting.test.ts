import { formatManagerHelpSupportCalendarDate } from '@/app/frontend_manager/manager_settings/settings_help_support/utils/ManagerSettingsHelpSupportDateFormatting';
import {
  formatHelpSupportIstTimestamp,
  formatHelpSupportLocalIsoDate,
  HelpSupportApiError,
  nextHelpSupportIdempotencyKey,
  resolveHelpSupportErrorKey,
  resolveSafeHelpSupportErrorMessage,
} from '@/app/frontend_manager/manager_settings/settings_help_support/utils/ManagerSettingsHelpSupportFormatting';
import { describe,expect,it } from 'vitest';

describe('formatManagerHelpSupportCalendarDate', () => {
  it('returns malformed or impossible calendar dates unchanged', () => {
    expect(formatManagerHelpSupportCalendarDate('2026-2-03', 'en')).toBe('2026-2-03');
    expect(formatManagerHelpSupportCalendarDate('2026-02-30', 'en')).toBe('2026-02-30');
  });
  it('formats a valid date-only value with a supported locale', () => {
    expect(formatManagerHelpSupportCalendarDate('2026-10-01', 'en')).not.toBe('2026-10-01');
    expect(formatManagerHelpSupportCalendarDate('2026-10-01', 'hi')).not.toBe('2026-10-01');
  });
  it('formats local ISO dates, exposes typed API error fields, maps error keys, and reuses fp keys', () => {
    expect(formatHelpSupportLocalIsoDate(new Date(2026, 0, 5, 0, 15, 0))).toBe('2026-01-05');
    expect(formatHelpSupportLocalIsoDate(new Date(2026, 11, 21, 23, 55, 0))).toBe('2026-12-21');
    const err = new HelpSupportApiError('Forbidden', 403, 'MANAGER.SUPPORT.FORBIDDEN');
    expect(err.statusCode).toBe(403);
    expect(err.errorCode).toBe('MANAGER.SUPPORT.FORBIDDEN');
    expect(resolveHelpSupportErrorKey(401, undefined)).toBe('UNAUTHORIZED');
    expect(resolveHelpSupportErrorKey(403, undefined)).toBe('FORBIDDEN');
    expect(resolveHelpSupportErrorKey(404, undefined)).toBe('NOT_FOUND');
    expect(resolveHelpSupportErrorKey(409, undefined)).toBe('CONFLICT');
    expect(resolveHelpSupportErrorKey(429, undefined)).toBe('RATE_LIMITED');
    expect(resolveHelpSupportErrorKey(503, 'DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveHelpSupportErrorKey(400, 'BAD_REQUEST')).toBe('GENERIC_BODY');
    const ref: { current: { fp: string; key: string } | null } = { current: null };
    let seq = 0;
    const mint = () => `idem-${++seq}`;
    expect(nextHelpSupportIdempotencyKey(ref, 'fp-a', mint)).toBe('idem-1');
    expect(nextHelpSupportIdempotencyKey(ref, 'fp-a', mint)).toBe('idem-1');
    expect(nextHelpSupportIdempotencyKey(ref, 'fp-b', mint)).toBe('idem-2');
    expect(formatHelpSupportLocalIsoDate(new Date('2026-12-31T20:00:00.000Z'))).toBe('2027-01-01');
    expect(formatHelpSupportIstTimestamp('2026-12-31T20:05:00.000Z')).toBe('2027-01-01 01:35');
    expect(resolveSafeHelpSupportErrorMessage('Cross-branch support ticket access denied', 403, undefined, 'Fallback')).toBe('Cross-branch support ticket access denied');
    expect(resolveSafeHelpSupportErrorMessage('JWT expired', 401, undefined, 'Fallback')).toBe('Fallback');
    expect(resolveSafeHelpSupportErrorMessage('DB timeout', 500, undefined, 'Fallback')).toBe('Fallback');
    expect(resolveSafeHelpSupportErrorMessage('Schema mismatch', 400, 'INVALID_RESPONSE_SCHEMA', 'Fallback')).toBe('Fallback');
  });
});
