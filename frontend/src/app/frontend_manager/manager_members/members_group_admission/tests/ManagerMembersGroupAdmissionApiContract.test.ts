import {
  createManagerGroupAdmissionBatch,
  fetchManagerGroupAdmissionBatches,
  fetchManagerGroupAdmissionOptions,
} from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import {
  MANAGER_MEMBERS_GROUP_ADMISSION_BATCHES_SCENARIO,
  MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO,
} from '@/app/frontend_manager/manager_members/members_group_admission/mocks/scenarios/manager_members_group_admission.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerMembersGroupAdmission API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates group admission batches with Zod', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_MEMBERS_GROUP_ADMISSION_BATCHES_SCENARIO,
      message: 'OK',
      requestId: 'req-1',
    });

    const batches = await fetchManagerGroupAdmissionBatches();
    expect(batches).toHaveLength(1);
    expect(batches[0]?.batchName).toBe('UPSC Morning Study Group');
  });

  it('validates group admission options with Zod', async () => {
    mockedApiFetch
      .mockResolvedValueOnce({
        success: true,
        data: { branchId: 'branch-main-001' },
        message: 'OK',
        requestId: 'req-2',
      })
      .mockResolvedValueOnce({
        success: true,
        data: MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO,
        message: 'OK',
        requestId: 'req-3',
      });

    const opts = await fetchManagerGroupAdmissionOptions();
    expect(opts.branchId).toBe('branch-main-001');
    expect(opts.plans).toHaveLength(1);
  });

  it('forwards mandatory idempotencyKey on batch creation POST', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { id: 'grp-new-1', batchId: 'GRP-NEW-1' },
      message: 'Created',
      requestId: 'req-4',
    });

    await createManagerGroupAdmissionBatch(
      {
        branchId: 'branch-main-001',
        groupName: 'SSC Batch',
        coordinatorName: 'Aarav',
        coordinatorPhone: '9876543210',
        planId: 'plan-1m',
        amountPaidMinor: 150000,
        paymentMode: 'CASH',
        members: [{ fullName: 'Aarav', phone: '9876543210', shiftId: 'shift-m', seatId: 'seat-1' }],
      },
      'idem-grp-1',
    );

    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/group-admission',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-grp-1' }),
    );
  });

  it('normalizes backend createdAt and shiftName batch metadata cleanly', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: [
        {
          id: 'grp-uuid-1',
          groupName: 'Evening SSC Batch',
          createdAt: '2026-12-10T09:00:00Z',
          memberCount: 12,
          shiftName: 'Evening',
          status: 'COMPLETED',
        },
      ],
      message: 'OK',
      requestId: 'req-5',
    });

    const batches = await fetchManagerGroupAdmissionBatches();
    expect(batches[0]?.date).toBe('2026-12-10');
    expect(batches[0]?.shift).toBe('Evening');
    expect(batches[0]?.count).toBe(12);
    expect(batches[0]?.status).toBe('Active');
  });
});
