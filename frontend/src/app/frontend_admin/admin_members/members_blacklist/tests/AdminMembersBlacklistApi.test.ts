import { fetchAdminBlacklist, nonBlankAdminBlacklistDisplayValue } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist_api';
import { ADMIN_MEMBERS_BLACKLIST_API } from '@/app/frontend_admin/admin_members/members_blacklist/config/admin_members_blacklist.url_config';
import { apiFetch } from '@/lib/api';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: vi.fn(() => 'idem-test-key'),
}));

describe('fetchAdminBlacklist API contract boundary', () => {
  afterEach(() => vi.clearAllMocks());

  it('calls the configured blacklist endpoint and maps valid records', async () => {
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: [{ id: 'bl-1', studentName: 'Rohan', phone: '9876543210', reason: 'Noise', blacklistedBy: 'Admin', status: 'BLACKLISTED' }],
    });
    const records = await fetchAdminBlacklist();
    expect(ADMIN_MEMBERS_BLACKLIST_API.LIST).toBe('/api/v1/admin/members/blacklist');
    expect(apiFetch).toHaveBeenCalledWith(`${ADMIN_MEMBERS_BLACKLIST_API.LIST}?page=1`);
    expect(records).toHaveLength(1);
    expect(records[0]?.name).toBe('Rohan');
  });

  it('rejects malformed envelopes via Zod schema validation', async () => {
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce(undefined);
    await expect(fetchAdminBlacklist()).rejects.toThrow();
  });

  it('hydrates branchName, pardonReason, pardonDate, pardonedBy, banValidUntil and maps REVOKED status to Pardoned', async () => {
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: [{
        id: 'bl-2',
        studentName: 'Asha Devi',
        phone: '9988776655',
        reason: 'Rule breach',
        blacklistedBy: 'Supervisor',
        status: 'REVOKED',
        branchId: 'branch-1',
        branchName: 'North Wing',
        banValidUntil: '2026-06-01',
        pardonReason: 'Written apology received',
        pardonDate: '2026-04-12',
        pardonedBy: 'Chief Admin',
      }],
    });
    const records = await fetchAdminBlacklist('branch-1', { limit: 100 });
    expect(apiFetch).toHaveBeenCalledWith(`${ADMIN_MEMBERS_BLACKLIST_API.LIST}?limit=100&page=1&branchId=branch-1`);
    expect(records[0]).toMatchObject({
      status: 'Pardoned',
      branch: 'North Wing',
      branchId: 'branch-1',
      banValidUntil: '2026-06-01',
      pardonReason: 'Written apology received',
      pardonDate: '2026-04-12',
      pardonedBy: 'Chief Admin',
    });
  });
});

describe('blacklist display-value normalization', () => {
  it('uses the unknown-value fallback for empty and whitespace-only API strings', () => {
    expect(nonBlankAdminBlacklistDisplayValue('')).toBe('—');
    expect(nonBlankAdminBlacklistDisplayValue('   ')).toBe('—');
    expect(nonBlankAdminBlacklistDisplayValue(undefined)).toBe('—');
    expect(nonBlankAdminBlacklistDisplayValue('A name')).toBe('A name');
  });
});
