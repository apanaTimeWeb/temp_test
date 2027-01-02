import {
  fetchManagerIdCardGenerator,
  fetchManagerStudentById,
  generateManagerIdCard,
  recordManagerIdCardPrint,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.api';
import { MANAGER_MEMBERS_ID_CARD_GENERATOR_API } from '@/app/frontend_manager/manager_members/members_id_card_generator/config/manager_members_id_card_generator.url_config';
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

    await expect(fetchManagerIdCardGenerator()).rejects.toMatchObject({
      message: 'Directory unavailable',
      statusCode: 503,
      errorCode: 'SERVICE_UNAVAILABLE',
    });
  });

  it('maps missing shift/seat/plan to empty strings instead of fake defaults', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: 'req-empty-1',
      data: [{
        id: 'mem-uuid-2',
        smartId: 'SM-102',
        name: 'Kabir Mehta',
        phone: '9876543211',
        status: 'ACTIVE',
        joined: '2026-12-20',
        shift: null,
        seat: null,
        plan: null,
        dueMinor: 0,
        currency: 'INR',
      }],
    });
    const list = await fetchManagerIdCardGenerator();
    expect(list[0]?.shift).toBe('');
    expect(list[0]?.seat).toBe('');
    expect(list[0]?.plan).toBe('');
  });

  it('normalizes uppercase PostgreSQL status and forwards idempotencyKey on issue/print mutations', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: 'req-pg-1',
      data: {
        id: 'mem-uuid-1',
        smartId: 'SM-101',
        name: 'Riya Kapoor',
        phone: '9876543210',
        status: 'ACTIVE',
        joined: '',
        shift: 'Morning',
        seat: 'S-05',
        plan: 'Monthly',
        dueMinor: 0,
        currency: 'INR',
      },
    });
    const detail = await fetchManagerStudentById('mem-uuid-1');
    expect(detail.status).toBe('Active');
    expect(detail.joined.length).toBeGreaterThan(0);

    mockedApiFetch.mockResolvedValueOnce({ success: true, message: 'ok', requestId: 'req-issue', data: { id: 'card-1' } });
    await generateManagerIdCard({ memberId: 'mem-uuid-1', templateCode: 'STANDARD_QR' }, 'idem-card-issue-1');
    expect(mockedApiFetch).toHaveBeenCalledWith(
      MANAGER_MEMBERS_ID_CARD_GENERATOR_API.ISSUE,
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-card-issue-1' }),
    );

    mockedApiFetch.mockResolvedValueOnce({ success: true, message: 'ok', requestId: 'req-print', data: { id: 'card-1' } });
    await recordManagerIdCardPrint('card-1', 'idem-card-print-1');
    expect(mockedApiFetch).toHaveBeenCalledWith(
      MANAGER_MEMBERS_ID_CARD_GENERATOR_API.RECORD_PRINT('card-1'),
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-card-print-1' }),
    );
  });
});
