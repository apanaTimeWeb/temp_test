import {
  exportManagerMembersDirectoryReport,
  fetchManagerMembersDirectory,
  graduateManagerMember,
  updateManagerMemberProfile,
  updateManagerMemberStatus,
} from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { mapManagerDirectoryRows } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryMapper';
import {
  MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST,
  MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED,
} from '@/app/frontend_manager/manager_members/members_directory/mocks/scenarios/manager_members_directory.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key-1',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerMembersDirectory API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates list response with Zod and passes filter params', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await fetchManagerMembersDirectory({ search: 'Aarav', status: 'ACTIVE' });
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/directory?search=Aarav&status=ACTIVE',
      { method: 'GET' },
    );
  });

  it('rejects malformed list payloads at boundary with INVALID_RESPONSE_SCHEMA', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { invalidShape: true },
      message: 'OK',
      requestId: 'req-2',
    });

    const res = await fetchManagerMembersDirectory();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on profile and status mutations', async () => {
    mockedApiFetch.mockResolvedValue({
      success: true,
      data: MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED,
      message: 'OK',
      requestId: 'req-3',
    });

    await updateManagerMemberProfile('mem-101', { name: 'Aarav', phone: '9876543210', email: '' }, 'idem-prof-1');
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/directory/mem-101',
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-prof-1' }),
    );

    await updateManagerMemberStatus('mem-101', 'ON_LEAVE', 'idem-stat-1');
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/directory/mem-101/status',
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-stat-1' }),
    );
  });

  it('validates CSV export contract', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { filename: 'members.csv', csv: 'id,name\n1,Aarav', count: 1 },
      message: 'OK',
      requestId: 'req-4',
    });

    const res = await exportManagerMembersDirectoryReport({ status: 'ACTIVE' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('members.csv');
      expect(res.data.count).toBe(1);
    }
  });

  it('forwards mandatory idempotencyKey on graduateMember POST and preserves profile fields in mapper', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED,
      message: 'Graduated',
      requestId: 'req-5',
    });

    const gradRes = await graduateManagerMember(
      'mem-101',
      { leftDate: '2026-12-15', duration: '12 Months', exam: 'UPSC', currentStatus: 'Cleared Exam', releaseSeat: true },
      'idem-grad-1',
    );
    expect(gradRes.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/directory/mem-101/graduate',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-grad-1' }),
    );

    const mapped = mapManagerDirectoryRows([
      {
        id: 'uuid-1',
        smartId: 'SM-1',
        name: 'Kiran Rao',
        phone: '9876543210',
        email: 'kiran@example.com',
        type: 'Premium',
        status: 'ACTIVE',
        joinDate: '2026-01-01',
        expiryDate: '2026-12-31',
        dob: '2001-05-10',
        gender: 'Female',
        guardian: 'parent@example.com',
        emergencyContact: '9876500001',
        referralPoints: 150,
      },
    ]);
    expect(mapped[0].dob).toBe('2001-05-10');
    expect(mapped[0].gender).toBe('Female');
    expect(mapped[0].guardian).toBe('parent@example.com');
    expect(mapped[0].emergencyContact).toBe('9876500001');
    expect(mapped[0].referralPoints).toBe(150);
  });
});
