import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '@/lib/api';
import { fetchManagerSeatsHistory } from '../api/manager_seats_history.api';
import { MANAGER_SEATS_HISTORY_API } from '../config/manager_seats_history.url_config';
import { MANAGER_SEATS_HISTORY_SCENARIOS } from '../mocks/scenarios/manager_seats_history.scenarios';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_seats_history.api contract', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('fetchManagerSeatsHistory validates and normalizes history rows', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_hist_1',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_SEATS_HISTORY_SCENARIOS.history,
    });

    const rows = await fetchManagerSeatsHistory();

    expect(mockApiFetch).toHaveBeenCalledWith(`${MANAGER_SEATS_HISTORY_API.HISTORY}?page=1&limit=200`);
    expect(rows).toHaveLength(2);
    expect(rows[0].seatNo).toBe('A-12');
    expect(rows[0].reason).toBe('Admission');
  });

  it('fetchManagerSeatsHistory throws a safe fallback error without leaking internal backend message', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: false,
      requestId: 'req_hist_err',
      statusCode: 500,
      message: 'Database offline',
    });

    await expect(fetchManagerSeatsHistory()).rejects.toThrow('Unable to load seats history data.');
  });

  it('fetchManagerSeatsHistory throws on malformed payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_hist_bad',
      statusCode: 200,
      message: 'ok',
      data: { invalid: true },
    });

    await expect(fetchManagerSeatsHistory()).rejects.toThrow();
  });

  it('normalizes backend New Admission / ACTIVE status variants cleanly', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_hist_norm',
      statusCode: 200,
      message: 'ok',
      data: [
        {
          seatNo: 'S-05',
          studentName: 'Kabir',
          smartId: 'SM-505',
          shift: 'Morning',
          occupiedFrom: '2026-04-01',
          occupiedTill: 'Present',
          duration: '30 days',
          reason: 'New Admission',
          status: 'ACTIVE',
        },
      ],
    });

    const rows = await fetchManagerSeatsHistory();
    expect(rows[0]?.reason).toBe('Admission');
    expect(rows[0]?.status).toBe('Active');
  });

  it('preserves COMPLETED and RELEASED distinctly instead of coercing to Expired', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_hist_statuses',
      statusCode: 200,
      message: 'ok',
      data: [
        { id: 'h-1', seatNo: 'A-1', studentName: 'A', smartId: '', shift: '', occupiedFrom: '2026-04-01', occupiedTill: '2026-04-01', duration: '0 days', reason: 'Seat Change', status: 'COMPLETED', isTransferred: true },
        { id: 'h-2', seatNo: 'A-2', studentName: 'B', smartId: '', shift: '', occupiedFrom: '2026-04-01', occupiedTill: '2026-04-10', duration: '9 days', reason: 'Release', status: 'RELEASED', isDeleted: true },
      ],
    });
    const rows = await fetchManagerSeatsHistory();
    expect(rows[0]?.status).toBe('Completed');
    expect(rows[0]?.duration).toBe('0 days');
    expect(rows[0]?.isTransferred).toBe(true);
    expect(rows[1]?.status).toBe('Released');
    expect(rows[1]?.isDeleted).toBe(true);
  });
});
