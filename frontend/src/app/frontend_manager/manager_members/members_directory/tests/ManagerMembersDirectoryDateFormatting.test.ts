import {
  formatDirectoryLocalIsoDate,
  formatManagerMemberDirectoryCalendarDate,
  resolveDirectoryErrorKey,
} from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDateFormatting';
import { displayValue } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDisplayValue';
import { describe, expect, it } from 'vitest';

describe('ManagerMemberDirectory display formatting', () => {
  it('uses a consistent nullable fallback and local calendar date semantics', () => {
    expect(displayValue(null)).toBe('—');
    expect(displayValue({ value: 'bad' })).toBe('—');
    expect(formatManagerMemberDirectoryCalendarDate('2026-10-17', 'en-GB')).toContain('17');
    expect(formatManagerMemberDirectoryCalendarDate('', 'en-GB')).toBe('—');
    expect(formatDirectoryLocalIsoDate(new Date(2026, 11, 21, 0, 30))).toBe('2026-12-21');
  });

  it('maps backend HTTP statuses and error codes to localized keys', () => {
    expect(resolveDirectoryErrorKey(401, undefined, 'LOAD_FAILED')).toBe('UNAUTHORIZED');
    expect(resolveDirectoryErrorKey(403, 'MANAGER.MEMBERS_DIR.FORBIDDEN', 'UPDATE_FAILED')).toBe('FORBIDDEN');
    expect(resolveDirectoryErrorKey(404, 'MANAGER.MEMBERS_DIR.NOT_FOUND', 'UPDATE_FAILED')).toBe('NOT_FOUND');
    expect(resolveDirectoryErrorKey(409, 'MANAGER.MEMBERS_DIR.CONFLICT', 'UPDATE_FAILED')).toBe('CONFLICT');
    expect(resolveDirectoryErrorKey(429, undefined, 'EXPORT_FAILED')).toBe('RATE_LIMITED');
    expect(resolveDirectoryErrorKey(503, 'MANAGER.MEMBERS_DIR.DATABASE_UNAVAILABLE', 'LOAD_FAILED')).toBe('SERVER_ERROR');
    expect(resolveDirectoryErrorKey(400, 'MANAGER.MEMBERS_DIR.VALIDATION_FAILED', 'UPDATE_FAILED')).toBe('UPDATE_FAILED');
  });
});
