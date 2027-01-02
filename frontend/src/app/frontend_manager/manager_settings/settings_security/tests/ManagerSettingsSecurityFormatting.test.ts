import { describe, expect, it } from 'vitest';
import {
  SecurityApiError,
  fingerprintSecurityPayload,
  formatSecurityLocalIsoDate,
  nextSecurityIdempotencyKey,
  resolveSafeSecurityErrorMessage,
  resolveSecurityErrorKey,
} from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityFormatting';
import { DEFAULT_MANAGER_PASSWORD_POLICY } from '@/app/frontend_manager/manager_settings/settings_security/schemas/ManagerSettingsSecuritySchema';

describe('ManagerSettingsSecurityFormatting', () => {
  it('formats local ISO date without UTC shift', () => {
    expect(formatSecurityLocalIsoDate(new Date(2026, 0, 5, 0, 15))).toBe('2026-01-05');
  });

  it('maps status and dotted error codes to localized error keys', () => {
    expect(resolveSecurityErrorKey(new SecurityApiError('x', 401))).toBe('ERR_UNAUTHORIZED');
    expect(resolveSecurityErrorKey(new SecurityApiError('x', 403))).toBe('ERR_FORBIDDEN');
    expect(resolveSecurityErrorKey(new SecurityApiError('x', 404))).toBe('ERR_NOT_FOUND');
    expect(resolveSecurityErrorKey(new SecurityApiError('x', 409))).toBe('ERR_CONFLICT');
    expect(resolveSecurityErrorKey(new SecurityApiError('x', 400))).toBe('ERR_VALIDATION');
    expect(resolveSecurityErrorKey(new SecurityApiError('x', undefined, 'MANAGER.SECURITY.FORBIDDEN'))).toBe('ERR_FORBIDDEN');
    expect(resolveSecurityErrorKey(new Error('boom'))).toBe('ERR_GENERIC');
  });

  it('reuses idempotency key on identical fingerprint and rotates on change', () => {
    let seq = 0;
    const mk = () => `k-${++seq}`;
    const fp1 = fingerprintSecurityPayload('a\0b\0b');
    const fp2 = fingerprintSecurityPayload('a\0c\0c');
    expect(fp1).not.toBe(fp2);
    expect(fp1.includes('a')).toBe(false);

    const s1 = nextSecurityIdempotencyKey(null, fp1, mk);
    const s2 = nextSecurityIdempotencyKey(s1, fp1, mk);
    const s3 = nextSecurityIdempotencyKey(s2, fp2, mk);
    expect(s1.key).toBe('k-1');
    expect(s2.key).toBe('k-1');
    expect(s3.key).toBe('k-2');
    expect(DEFAULT_MANAGER_PASSWORD_POLICY.minLength).toBe(12);
    expect(formatSecurityLocalIsoDate(new Date('2026-12-31T20:00:00.000Z'))).toBe('2027-01-01');
    expect(resolveSafeSecurityErrorMessage('Cross-branch access denied', 403, undefined, 'Fallback')).toBe('Cross-branch access denied');
    expect(resolveSafeSecurityErrorMessage('JWT invalid', 401, undefined, 'Fallback')).toBe('Fallback');
    expect(resolveSafeSecurityErrorMessage('DB timeout', 500, undefined, 'Fallback')).toBe('Fallback');
    expect(resolveSafeSecurityErrorMessage('Schema mismatch', 400, 'INVALID_RESPONSE_SCHEMA', 'Fallback')).toBe('Fallback');
  });
});
