import {
  formatIdCardIstIsoDate,
  formatIdCardLocalIsoDate,
  formatManagerIdCardGeneratorCurrency,
  fromManagerIdCardGeneratorMinorUnits,
  isIdCardActionable4xx,
  resolveIdCardErrorKey,
  resolveSafeIdCardErrorMessage,
  toManagerIdCardGeneratorMinorUnits,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/utils/ManagerMembersIdCardGeneratorCurrencyFormatting';
import { describe,expect,it } from 'vitest';

describe('ManagerMembersIdCardGeneratorCurrencyFormatting', () => {
  it('converts major units to integer minor units without floating-point drift', () => {
    expect(toManagerIdCardGeneratorMinorUnits(12.34, 'INR', 'en-IN')).toBe(1234);
  });

  it('formats minor units with the supplied locale and currency', () => {
    expect(formatManagerIdCardGeneratorCurrency(123400, 'INR', 'en-IN')).toContain('1,234');
  });

  it('returns a safe fallback for malformed currency codes rather than throwing', () => {
    expect(formatManagerIdCardGeneratorCurrency(1000, 'bad', 'en-IN')).toBe('—');
  });

  it('converts integer minor units into a form-friendly major-unit number', () => {
    expect(fromManagerIdCardGeneratorMinorUnits(1234, 'INR', 'en-IN')).toBe(12.34);
  });

  it('handles a zero-minor-unit currency without hardcoding a factor of 100', () => {
    expect(fromManagerIdCardGeneratorMinorUnits(1500, 'JPY', 'ja-JP')).toBe(1500);
    expect(toManagerIdCardGeneratorMinorUnits(1500, 'JPY', 'ja-JP')).toBe(1500);
    expect(formatManagerIdCardGeneratorCurrency(1234, 'KWD', 'en-US')).toContain('1.234');
    expect(toManagerIdCardGeneratorMinorUnits(1.234, 'KWD', 'en-US')).toBe(1234);
  });

  it('formats local ISO dates and maps backend status/error codes to localized keys', () => {
    expect(formatIdCardLocalIsoDate(new Date(2026, 11, 21, 0, 30))).toBe('2026-12-21');
    expect(resolveIdCardErrorKey(401)).toBe('UNAUTHORIZED');
    expect(resolveIdCardErrorKey(403, 'MANAGER.ID_CARD.FORBIDDEN')).toBe('FORBIDDEN');
    expect(resolveIdCardErrorKey(404, 'MANAGER.ID_CARD.NOT_FOUND')).toBe('NOT_FOUND');
    expect(resolveIdCardErrorKey(409, 'MANAGER.ID_CARD.CONFLICT')).toBe('CONFLICT');
    expect(resolveIdCardErrorKey(429)).toBe('RATE_LIMITED');
    expect(resolveIdCardErrorKey(503, 'MANAGER.ID_CARD.DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveIdCardErrorKey(400, 'MANAGER.ID_CARD.VALIDATION_FAILED')).toBe('GENERIC_BODY');
    expect(formatIdCardIstIsoDate(new Date('2026-12-20T20:00:00.000Z'))).toBe('2026-12-21');
    expect(isIdCardActionable4xx(409, 'MANAGER.ID_CARD.CONFLICT')).toBe(true);
    expect(isIdCardActionable4xx(401, 'MANAGER.ID_CARD.UNAUTHORIZED')).toBe(false);
    expect(isIdCardActionable4xx(500, 'INTERNAL_SERVER_ERROR')).toBe(false);
    expect(isIdCardActionable4xx(502, 'INVALID_RESPONSE_SCHEMA')).toBe(false);
    expect(resolveSafeIdCardErrorMessage('Cannot issue ID card for an expired membership', 409, 'MANAGER.ID_CARD.CONFLICT', 'Fallback')).toBe('Cannot issue ID card for an expired membership');
    expect(resolveSafeIdCardErrorMessage('SELECT * FROM admin_members', 409, 'MANAGER.ID_CARD.CONFLICT', 'Fallback')).toBe('Fallback');
    expect(resolveSafeIdCardErrorMessage('Internal DB error', 500, 'INTERNAL_SERVER_ERROR', 'Fallback')).toBe('Fallback');
  });
});
