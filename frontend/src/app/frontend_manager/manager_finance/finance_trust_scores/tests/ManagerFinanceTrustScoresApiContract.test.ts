import {
  exportManagerTrustScoresReport,
  fetchManagerTrustScoreById,
  fetchManagerTrustScores,
} from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.api';
import { MANAGER_FINANCE_TRUST_SCORES_API } from '@/app/frontend_manager/manager_finance/finance_trust_scores/config/manager_finance_trust_scores.url_config';
import { MANAGER_FINANCE_TRUST_SCORES_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_trust_scores/mocks/scenarios/manager_finance_trust_scores.scenarios';
import * as apiModule from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    apiFetch: vi.fn(),
  };
});

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_finance_trust_scores.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend domain rows via Zod schema on fetchManagerTrustScores', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_FINANCE_TRUST_SCORES_SCENARIOS.backendDomainRows,
    });

    const res = await fetchManagerTrustScores({ badge: 'Silver' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].rank).toBe(1);
      expect(res.data[0].studentName).toBe('Rohan Gupta');
      expect(res.data[0].trustScore).toBe(88);
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_FINANCE_TRUST_SCORES_API.LIST}?badge=Silver`,
      { method: 'GET' },
    );
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: { bad: true },
    });

    const res = await fetchManagerTrustScores();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('fetches trust score detail by smartId via STUDENT route', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: MANAGER_FINANCE_TRUST_SCORES_SCENARIOS.backendDomainRows[0],
    });

    const res = await fetchManagerTrustScoreById('LIB-1030');
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.smartId).toBe('LIB-1030');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_TRUST_SCORES_API.STUDENT('LIB-1030'),
      { method: 'GET' },
    );
  });

  it('validates CSV export payload on exportManagerTrustScoresReport', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: { filename: 'trust-scores.csv', csv: 'smartId,trustScore\nLIB-1030,88', count: 1 },
    });

    const res = await exportManagerTrustScoresReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('trust-scores.csv');
      expect(res.data.count).toBe(1);
    }
  });

  it('normalizes uppercase PostgreSQL badge enums and nullable shift values', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: [
        {
          id: 'ts-1',
          studentName: 'Ananya Verma',
          smartId: 'SM-901',
          shift: null,
          trustScore: 92,
          totalPromises: 5,
          timesChanged: 0,
          fulfilledCount: 5,
          badge: 'RELIABLE',
        },
      ],
    });

    const res = await fetchManagerTrustScores();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].badge).toBe('reliable');
      expect(res.data[0].shift).toBe('');
    }
  });

  it('forwards shift filter query param on list and CSV export requests', async () => {
    mockApiFetch
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        requestId: 'req-5',
        data: [],
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        requestId: 'req-6',
        data: { filename: 'trust.csv', csv: 'Smart ID', count: 0 },
      });

    await fetchManagerTrustScores({ badge: 'RELIABLE', shift: 'Morning,Evening', search: 'Ananya' });
    await exportManagerTrustScoresReport({ badge: 'RELIABLE', shift: 'Morning,Evening' });

    expect(apiModule.apiFetch).toHaveBeenNthCalledWith(
      1,
      `${MANAGER_FINANCE_TRUST_SCORES_API.LIST}?badge=RELIABLE&shift=Morning%2CEvening&search=Ananya`,
      { method: 'GET' },
    );
    expect(apiModule.apiFetch).toHaveBeenNthCalledWith(
      2,
      `${MANAGER_FINANCE_TRUST_SCORES_API.EXPORT_CSV}?badge=RELIABLE&shift=Morning%2CEvening`,
      { method: 'GET' },
    );
  });
});
