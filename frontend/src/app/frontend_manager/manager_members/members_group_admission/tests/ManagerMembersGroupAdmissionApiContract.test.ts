import {
  createManagerGroupAdmissionBatch,
  fetchManagerGroupAdmissionBatches,
  fetchManagerGroupAdmissionOptions,
} from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import { buildGroupBatchPayload } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionPayloadBuilder';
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
    expect(batches[0]?.status).toBe('Completed');
  });

  it('builds group batch payload with explicit coordinator, mode, discount, extra fields, and zero-amount support', () => {
    const res = buildGroupBatchPayload(
      {
        branchId: 'branch-1',
        plans: [{ id: 'plan-a', name: 'Monthly', priceMinor: 100000 }, { id: 'plan-b', name: 'Quarterly', priceMinor: 250000 }],
        shifts: [{ id: 'sh-m', name: 'Morning' }, { id: 'sh-e', name: 'Evening' }],
        availableSeats: [{ id: 'st-1', seatCode: 'A1', status: 'FREE' }, { id: 'st-2', seatCode: 'A2', status: 'FREE' }],
        availableLockers: [{ id: 'lk-1', lockerCode: 'L1', status: 'FREE' }],
      },
      'Batch Alpha',
      [
        { id: '1', name: 'Asha', phone: '9876543211', email: '', gender: 'Female', guardianPhone: '9876543200', preparationFor: 'UPSC', plan: 'Monthly', shift: 'Morning', seatPreference: 'A1', lockerPreference: 'L1', paymentMode: 'CASH' },
        { id: '2', name: 'Kiran', phone: '9876543212', email: '', gender: 'Male', guardianPhone: '', preparationFor: 'SSC', plan: 'Monthly', shift: 'Evening', seatPreference: 'A2', paymentMode: 'UPI' },
      ],
      { coordinatorName: 'Ravi Coord', coordinatorPhone: '9876543299', planName: 'Monthly', paymentMode: 'UPI', discountRupees: 2000 },
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.payload.coordinatorName).toBe('Ravi Coord');
      expect(res.payload.coordinatorPhone).toBe('9876543299');
      expect(res.payload.paymentMode).toBe('UPI');
      expect(res.payload.discountMinor).toBe(200000);
      expect(res.payload.amountPaidMinor).toBe(0);
      expect(res.payload.members[0]?.lockerId).toBe('lk-1');
      expect(res.payload.members[0]?.parentPhone).toBe('9876543200');
      expect(res.payload.members[0]?.department).toBe('UPSC');
    }
  });

  it('auto-resolves Any Seat preference to next unused free seat without failing', () => {
    const res = buildGroupBatchPayload(
      {
        branchId: 'branch-1',
        plans: [{ id: 'plan-a', name: 'Monthly', priceMinor: 100000 }],
        shifts: [{ id: 'sh-m', name: 'Morning' }],
        availableSeats: [
          { id: 'st-1', seatCode: 'A1', status: 'FREE' },
          { id: 'st-2', seatCode: 'A2', status: 'FREE' },
        ],
      },
      'Auto Seat Batch',
      [
        { id: '1', name: 'Asha', phone: '9876543211', email: '', gender: 'Female', guardianPhone: '', preparationFor: '', plan: 'Monthly', shift: 'Morning', seatPreference: 'Any Seat' },
        { id: '2', name: 'Kiran', phone: '9876543212', email: '', gender: 'Male', guardianPhone: '', preparationFor: '', plan: 'Monthly', shift: 'Morning', seatPreference: 'A1' },
      ],
      { coordinatorName: 'Ravi Coord', coordinatorPhone: '9876543299', planName: 'Monthly', paymentMode: 'CASH' },
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      // Explicit "A1" (st-1) is reserved for row 2; "Any Seat" row 1 gets next unused seat (st-2).
      expect(res.payload.members[0]?.seatId).toBe('st-2');
      expect(res.payload.members[1]?.seatId).toBe('st-1');
    }
  });
});
