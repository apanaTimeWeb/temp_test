import {
  fetchManagerNewAdmissionBranchInfo,
  fetchManagerNewAdmissionOptions,
  submitManagerNewAdmission,
} from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
import {
  MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO,
  MANAGER_MEMBERS_NEW_ADMISSION_CREATED_SCENARIO,
  MANAGER_MEMBERS_NEW_ADMISSION_OPTIONS_SCENARIO,
} from '@/app/frontend_manager/manager_members/members_new_admission/mocks/scenarios/manager_members_new_admission.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerMembersNewAdmission API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates branch-info and admission options with Zod', async () => {
    mockedApiFetch
      .mockResolvedValueOnce({
        success: true,
        data: MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO,
        message: 'OK',
        requestId: 'req-1',
      })
      .mockResolvedValueOnce({
        success: true,
        data: MANAGER_MEMBERS_NEW_ADMISSION_OPTIONS_SCENARIO,
        message: 'OK',
        requestId: 'req-2',
      });

    const branchRes = await fetchManagerNewAdmissionBranchInfo();
    expect(branchRes.success).toBe(true);
    const optRes = await fetchManagerNewAdmissionOptions('branch-main-001');
    expect(optRes.success).toBe(true);
    if (optRes.success) {
      expect(optRes.data.plans).toHaveLength(1);
    }
  });

  it('rejects malformed branch-info payloads at boundary', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { unexpected: true },
      message: 'OK',
      requestId: 'req-3',
    });

    const res = await fetchManagerNewAdmissionBranchInfo();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on admission POST', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_MEMBERS_NEW_ADMISSION_CREATED_SCENARIO,
      message: 'Created',
      requestId: 'req-4',
    });

    const res = await submitManagerNewAdmission({ fullName: 'Aarav' }, 'idem-admit-1');
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/members/new-admission',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-admit-1' }),
    );
  });
});
