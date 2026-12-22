import { managerBranchInfoDraftSchema } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import {
  BranchInfoApiError,
  nextBranchInfoIdempotencyKey,
  resolveBranchInfoErrorKey,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoFormatting';
import { describe,expect,it } from 'vitest';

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
  wifiSsid: 'SmartLibrary_Student_5G',
  wifiPassword: 'StudyHub@2026',
  wifiSecurity: 'WPA' as const,
  wifiFrequency: 'Dual-Band 5 GHz / 2.4 GHz High-Speed',
  wifiInstructions: 'Scan to connect student Wi-Fi',
};

describe('managerBranchInfoDraftSchema', () => {
  it('accepts a complete local draft without asserting persistence', () => {
    expect(managerBranchInfoDraftSchema.safeParse(validDraft).success).toBe(true);
  });

  it('rejects blank names and invalid email addresses', () => {
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, branchName: ' ' }).success).toBe(false);
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, email: 'invalid' }).success).toBe(false);
    expect(managerBranchInfoDraftSchema.safeParse({ ...validDraft, supportEmail: 'invalid-support' }).success).toBe(false);
  });

  it('validates all branch operational and support fields', () => {
    const result = managerBranchInfoDraftSchema.safeParse(validDraft);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.libraryType).toBe('Private');
      expect(result.data.totalSeatingCapacity).toBe(120);
      expect(result.data.currency).toBe('INR (₹)');
      expect(result.data.timezone).toBe('Asia/Kolkata (IST)');
      expect(result.data.supportPhone).toBe('+91 9876543299');
      expect(result.data.wifiSsid).toBe('SmartLibrary_Student_5G');
      expect(result.data.wifiPassword).toBe('StudyHub@2026');
      expect(result.data.wifiSecurity).toBe('WPA');
    }
  });

  it('provides default wifi configuration when wifi fields are omitted', () => {
    const withoutWifi: Record<string, unknown> = { ...validDraft };
    delete withoutWifi.wifiSsid;
    delete withoutWifi.wifiPassword;
    delete withoutWifi.wifiSecurity;
    const result = managerBranchInfoDraftSchema.safeParse(withoutWifi);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.wifiSsid).toBe('SmartLibrary_Student_5G');
      expect(result.data.wifiPassword).toBe('StudyHub@2026');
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
  });
});
