import {
  exportManagerSeatGapReport,
  fetchManagerSeatGapEnquiries,
  fetchManagerSeatGapReport,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.api';
import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/mocks/scenarios/manager_accounts_seat_gap_report.scenarios';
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

describe('manager_accounts_seat_gap_report.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates seat gap rows via Zod schema', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS.populated,
    });

    const res = await fetchManagerSeatGapReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].seatNo).toBe('A-12');
      expect(res.data[0].gapDays).toBe(11);
    }
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: { bad: true },
    });

    const res = await fetchManagerSeatGapReport();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('normalizes enquiries and CSV export payloads', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS.enquiries,
    });
    const leads = await fetchManagerSeatGapEnquiries();
    expect(leads.success).toBe(true);
    if (leads.success) {
      expect(leads.data[0].intent).toBe('Hot');
    }

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: { filename: 'seat-gap.csv', csv: 'seatNo,gapDays\nA-12,11', count: 1 },
    });
    const csv = await exportManagerSeatGapReport();
    expect(csv.success).toBe(true);
    if (csv.success) {
      expect(csv.data.filename).toBe('seat-gap.csv');
    }
  });
});
