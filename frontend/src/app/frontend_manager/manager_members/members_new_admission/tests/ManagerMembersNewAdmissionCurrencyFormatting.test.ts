import { formatManagerNewAdmissionCurrency,fromManagerNewAdmissionMinorUnits,toManagerNewAdmissionMinorUnits } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionCurrencyFormatting';
import {
  extractSafeAdmissionServerError,
  formatAdmissionIstIsoDate,
  isAdmissionActionable4xx,
} from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { describe,expect,it } from 'vitest';

describe('ManagerMembersNewAdmissionCurrencyFormatting', () => {
  it('converts major units to integer minor units without floating-point drift', () => {
    expect(toManagerNewAdmissionMinorUnits(12.34, 'INR', 'en-IN')).toBe(1234);
  });

  it('formats minor units with the supplied locale and currency', () => {
    expect(formatManagerNewAdmissionCurrency(123400, 'INR', 'en-IN')).toContain('1,234');
  });

  it('returns a safe fallback for malformed currency codes rather than throwing', () => {
    expect(formatManagerNewAdmissionCurrency(1000, 'bad', 'en-IN')).toBe('—');
  });

  it('converts integer minor units into a form-friendly major-unit number', () => {
    expect(fromManagerNewAdmissionMinorUnits(1234, 'INR', 'en-IN')).toBe(12.34);
  });

  it('handles a zero-minor-unit currency without hardcoding a factor of 100', () => {
    expect(fromManagerNewAdmissionMinorUnits(1500, 'JPY', 'ja-JP')).toBe(1500);
    expect(toManagerNewAdmissionMinorUnits(1500, 'JPY', 'ja-JP')).toBe(1500);
    expect(formatManagerNewAdmissionCurrency(1234, 'KWD', 'en-US')).toContain('1.234');
    expect(toManagerNewAdmissionMinorUnits(1.234, 'KWD', 'en-US')).toBe(1234);
  });

  it('guards actionable 4xx server messages and formats IST business dates', () => {
    expect(formatAdmissionIstIsoDate(new Date('2026-12-20T20:00:00.000Z'))).toBe('2026-12-21');
    expect(isAdmissionActionable4xx(403, 'MANAGER.NEW_ADMISSION.FORBIDDEN')).toBe(true);
    expect(isAdmissionActionable4xx(401, 'MANAGER.NEW_ADMISSION.UNAUTHORIZED')).toBe(false);
    expect(isAdmissionActionable4xx(500, 'INTERNAL_SERVER_ERROR')).toBe(false);
    expect(isAdmissionActionable4xx(502, 'INVALID_RESPONSE_SCHEMA')).toBe(false);
    expect(extractSafeAdmissionServerError({ message: 'Please select an eligible shift', statusCode: 400, errorCode: 'VALIDATION_FAILED' })).toBe('Please select an eligible shift');
    expect(extractSafeAdmissionServerError({ message: 'Internal PG failure', statusCode: 500, errorCode: 'INTERNAL_SERVER_ERROR' })).toBeUndefined();
    expect(extractSafeAdmissionServerError({ message: 'Unauthorized', statusCode: 401, errorCode: 'UNAUTHORIZED' })).toBeUndefined();
  });
});
