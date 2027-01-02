import { managerBranchInfoDraftSchema } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import {
  BranchInfoApiError,
  nextBranchInfoIdempotencyKey,
  resolveBranchInfoErrorKey,
  resolveSafeBranchInfoErrorMessage,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoFormatting';
import { describe, expect, it } from 'vitest';

const validDraft = {
  branchName: 'Example Branch',
  branchCode: 'EX-01',
  address: 'Example address',
  phone: '+91 9876543210',
  email: 'branch@example.com',
  managerName: 'Example Manager',
  workingHours: '08:00-20:00',
  libraryLogo: '',
  establishmentDate: '2021-08-15',
  libraryType: 'Private',
  totalSeatingCapacity: 120,
  totalFloors: '2 Floors',
  totalShifts: '3 Shifts',
  timezone: 'Asia/Kolkata (IST)',
  currency: 'INR (₹)',
  supportPhone: '+91 9876543299',
  supportEmail: 'support@example.com',
  profileCreatedDate: '2023-01-15',
  lastUpdatedDate: '2026-10-25',
  wifiSsid: 'Branch_Student_5G',
  wifiPassword: 'BranchPass@2026',
  wifiSecurity: 'WPA2' as const,
  wifiFrequency: 'Dual-Band 5 GHz',
  wifiInstructions: 'Ask front desk',
};

describe('managerBranchInfoDraftSchema', () => {
  it('accepts a complete draft including zero capacity and empty supportEmail clear', () => {
    expect(managerBranchInfoDraftSchema.safeParse(validDraft).success).toBe(true);
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, totalSeatingCapacity: 0, supportEmail: '' }).success).toBe(true);
  });

  it('rejects blank names, invalid email addresses, and SSID/password over 120 chars', () => {
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, branchName: ' ' }).success).toBe(false);
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, email: 'invalid' }).success).toBe(false);
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, supportEmail: 'invalid-support' }).success).toBe(false);
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, wifiSsid: 'a'.repeat(121) }).success).toBe(false);
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, wifiPassword: 'p'.repeat(121) }).success).toBe(false);
  });

  it('accepts WPA/WPA2/WPA3/WEP/nopass and rejects unsupported security protocols', () => {
    for (const sec of ['WPA', 'WPA2', 'WPA3', 'WEP', 'nopass'] as const) {
      expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, wifiSecurity: sec }).success).toBe(true);
    }
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, wifiSecurity: 'UNKNOWN' }).success).toBe(false);
  });

  it('defaults omitted wifi fields to empty strings instead of fabricated credentials', () => {
    const withoutWifi: Record<string, unknown> = { ...validDraft };
    delete withoutWifi.wifiSsid;
    delete withoutWifi.wifiPassword;
    delete withoutWifi.wifiSecurity;
    delete withoutWifi.wifiFrequency;
    delete withoutWifi.wifiInstructions;
    const result = managerBranchInfoDraftSchema.safeParse(withoutWifi);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.wifiSsid).toBe('');
      expect(result.data.wifiPassword).toBe('');
      expect(result.data.wifiFrequency).toBe('');
      expect(result.data.wifiInstructions).toBe('');
      expect(result.data.wifiSecurity).toBe('WPA');
    }
  });

  it('exposes typed BranchInfoApiError fields, maps localized error keys, and reuses fp idempotency keys', () => {
    const err = new BranchInfoApiError('Forbidden', 403, 'MANAGER.BRANCH_INFO.FORBIDDEN');
    expect(err.statusCode).toBe(403);
    expect(err.errorCode).toBe('MANAGER.BRANCH_INFO.FORBIDDEN');
    expect(resolveBranchInfoErrorKey(401, undefined)).toBe('UNAUTHORIZED');
    expect(resolveBranchInfoErrorKey(403, undefined)).toBe('FORBIDDEN');
    expect(resolveBranchInfoErrorKey(404, undefined)).toBe('NOT_FOUND');
    expect(resolveBranchInfoErrorKey(409, undefined)).toBe('CONFLICT');
    expect(resolveBranchInfoErrorKey(429, undefined)).toBe('RATE_LIMITED');
    expect(resolveBranchInfoErrorKey(503, 'DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveBranchInfoErrorKey(400, 'BAD_REQUEST')).toBe('GENERIC_BODY');
    const ref: { current: { fp: string; key: string } | null } = { current: null };
    let seq = 0;
    const mint = () => `idem-${++seq}`;
    expect(nextBranchInfoIdempotencyKey(ref, 'fp-1', mint)).toBe('idem-1');
    expect(nextBranchInfoIdempotencyKey(ref, 'fp-1', mint)).toBe('idem-1');
    expect(nextBranchInfoIdempotencyKey(ref, 'fp-2', mint)).toBe('idem-2');
    expect(resolveSafeBranchInfoErrorMessage('Cross-branch update denied', 403, undefined, 'Fallback')).toBe('Cross-branch update denied');
    expect(resolveSafeBranchInfoErrorMessage('JWT invalid', 401, undefined, 'Fallback')).toBe('Fallback');
    expect(resolveSafeBranchInfoErrorMessage('DB timeout', 500, undefined, 'Fallback')).toBe('Fallback');
    expect(resolveSafeBranchInfoErrorMessage('Schema mismatch', 400, 'INVALID_RESPONSE_SCHEMA', 'Fallback')).toBe('Fallback');
  });
});
