import {
  createManagerAlumniRecord,
  fetchManagerAlumniActiveMembers,
  fetchManagerAlumniRecords,
} from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import {
  MANAGER_MEMBERS_ALUMNI_MEMBERS_SCENARIO,
  MANAGER_MEMBERS_ALUMNI_RECORDS_SCENARIO,
} from '@/app/frontend_manager/manager_members/members_alumni/mocks/scenarios/manager_members_alumni.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerMembersAlumni API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates alumni records and active members with Zod', async () => {
    mockedApiFetch
      .mockResolvedValueOnce({
        success: true,
        data: MANAGER_MEMBERS_ALUMNI_RECORDS_SCENARIO,
        message: 'OK',
        requestId: 'req-1',
      })
      .mockResolvedValueOnce({
        success: true,
        data: MANAGER_MEMBERS_ALUMNI_MEMBERS_SCENARIO,
        message: 'OK',
        requestId: 'req-2',
      });

    const recRes = await fetchManagerAlumniRecords();
    expect(recRes.success).toBe(true);
    const memRes = await fetchManagerAlumniActiveMembers();
    expect(memRes.success).toBe(true);
  });

  it('rejects malformed alumni records payload at boundary', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { invalidShape: true },
      message: 'OK',
      requestId: 'req-3',
    });

    const res = await fetchManagerAlumniRecords();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on alumni creation POST', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { id: 'alm-202' },
      message: 'Created',
      requestId: 'req-4',
    });

    const res = await createManagerAlumniRecord({ memberId: 'mem-101', exam: 'UPSC' }, 'idem-alm-1');
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/alumni',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-alm-1' }),
    );
  });
});
