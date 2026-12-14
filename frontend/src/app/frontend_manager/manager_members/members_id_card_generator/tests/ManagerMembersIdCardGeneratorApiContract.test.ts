import { fetchManagerIdCardGenerator } from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.api';
import { MANAGER_MEMBERS_ID_CARD_GENERATOR_SCENARIO_LIST } from '@/app/frontend_manager/manager_members/members_id_card_generator/mocks/scenarios/manager_members_id_card_generator.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerMembersIdCardGenerator API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('normalizes and validates directory students with Zod', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_MEMBERS_ID_CARD_GENERATOR_SCENARIO_LIST,
      message: 'OK',
      requestId: 'req-1',
    });

    const students = await fetchManagerIdCardGenerator();
    expect(students).toHaveLength(1);
    expect(students[0]?.smartId).toBe('LIB-101');
    expect(students[0]?.status).toBe('Active');
  });

  it('propagates API failure errors rather than returning empty fallback data', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: false,
      data: null,
      message: 'Directory unavailable',
      errorCode: 'SERVICE_UNAVAILABLE',
      statusCode: 503,
      requestId: 'req-2',
    });

    await expect(fetchManagerIdCardGenerator()).rejects.toThrow('Directory unavailable');
  });
});
