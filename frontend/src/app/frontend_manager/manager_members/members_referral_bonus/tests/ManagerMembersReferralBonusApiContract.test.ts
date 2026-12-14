import {
  approveManagerReferralBonus,
  createManagerReferralBonus,
  fetchManagerReferralBonusMembers,
  fetchManagerReferralBonuses,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.api';
import {
  MANAGER_MEMBERS_REFERRAL_BONUS_MEMBERS_SCENARIO,
  MANAGER_MEMBERS_REFERRAL_BONUS_SCENARIO_LIST,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/mocks/scenarios/manager_members_referral_bonus.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerMembersReferralBonus API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates referral list and candidate members with Zod', async () => {
    mockedApiFetch
      .mockResolvedValueOnce({
        success: true,
        data: MANAGER_MEMBERS_REFERRAL_BONUS_SCENARIO_LIST,
        message: 'OK',
        requestId: 'req-1',
      })
      .mockResolvedValueOnce({
        success: true,
        data: MANAGER_MEMBERS_REFERRAL_BONUS_MEMBERS_SCENARIO,
        message: 'OK',
        requestId: 'req-2',
      });

    const listRes = await fetchManagerReferralBonuses();
    expect(listRes.success).toBe(true);
    const memRes = await fetchManagerReferralBonusMembers();
    expect(memRes.success).toBe(true);
  });

  it('rejects malformed referral list payload at boundary', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { invalidShape: true },
      message: 'OK',
      requestId: 'req-3',
    });

    const res = await fetchManagerReferralBonuses();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on create and approve mutations', async () => {
    mockedApiFetch
      .mockResolvedValueOnce({
        success: true,
        data: { id: 'ref-202' },
        message: 'Created',
        requestId: 'req-4',
      })
      .mockResolvedValueOnce({
        success: true,
        data: { id: 'ref-202', status: 'CREDITED' },
        message: 'Approved',
        requestId: 'req-5',
      });

    const createRes = await createManagerReferralBonus(
      { referrerMemberId: 'mem-101', referredMemberName: 'Rohan', bonusMinor: 10000 },
      'idem-ref-create-1',
    );
    expect(createRes.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/referral-bonus',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-ref-create-1' }),
    );

    const appRes = await approveManagerReferralBonus('ref-202', 'idem-ref-approve-1');
    expect(appRes.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/referral-bonus/ref-202/approve',
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-ref-approve-1' }),
    );
  });
});
