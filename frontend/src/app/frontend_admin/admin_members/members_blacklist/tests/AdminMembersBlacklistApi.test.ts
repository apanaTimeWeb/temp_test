import { fetchAdminBlacklist, nonBlankAdminBlacklistDisplayValue } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist_api';
import { ADMIN_BLACKLIST_API_LIST } from '@/app/frontend_admin/admin_members/members_blacklist/config/admin_members_blacklist.url_config';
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
    expect(ADMIN_BLACKLIST_API_LIST).toBe('/api/v1/admin/members/blacklist');
    expect(apiFetch).toHaveBeenCalledWith(ADMIN_BLACKLIST_API_LIST);
    expect(records).toHaveLength(1);
    expect(records[0]?.name).toBe('Rohan');
  });

  it('rejects malformed envelopes via Zod schema validation', async () => {
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce(undefined);
    await expect(fetchAdminBlacklist()).rejects.toThrow();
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
