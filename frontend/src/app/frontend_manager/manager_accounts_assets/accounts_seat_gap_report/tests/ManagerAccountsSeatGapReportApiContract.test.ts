import {
  exportManagerSeatGapReport,
  fetchManagerSeatGapEnquiries,
  fetchManagerSeatGapReport,
  updateManagerSeatGapStatus,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.api';
import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/config/manager_accounts_seat_gap_report.url_config';
import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/mocks/scenarios/manager_accounts_seat_gap_report.scenarios';
import {
  SeatGapDomainError,
  resolveSeatGapErrorMessage,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportErrorHelpers';
import * as apiModule from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_accounts_seat_gap_report.api contracts', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('validates seat gap rows via Zod schema and clamps limit <= 100', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS.populated,
    });

    const res = await fetchManagerSeatGapReport({ limit: 500 });
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.LIST}?limit=100`,
      { method: 'GET' },
    );
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].seatNo).toBe('A-12');
      expect(res.data[0].gapDays).toBe(11);
    }
  });

  it('returns INVALID_RESPONSE_SCHEMA when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({ success: true, message: 'OK', requestId: 'req-bad', data: { bad: true } });
    const res = await fetchManagerSeatGapReport();
    expect(res.success).toBe(false);
    if (!res.success) expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
  });

  it('normalizes thrown ApiResponseError using real host signature and preserves 4xx message', async () => {
    mockApiFetch.mockRejectedValueOnce(
      new apiModule.ApiResponseError('Requested branchId is outside JWT branch scope.', {
        errorCode: 'ACCOUNTING.SEAT_GAP.FORBIDDEN',
        statusCode: 403,
        requestId: 'req-403',
      }),
    );
    const res = await fetchManagerSeatGapReport();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(403);
      expect(res.errorCode).toBe('ACCOUNTING.SEAT_GAP.FORBIDDEN');
      expect(res.message).toBe('Requested branchId is outside JWT branch scope.');
      expect(
        resolveSeatGapErrorMessage(new SeatGapDomainError(res.errorCode, res.statusCode, res.message), (k) => `ERR:${k}`),
      ).toBe('Requested branchId is outside JWT branch scope.');
      expect(
        resolveSeatGapErrorMessage(
          new SeatGapDomainError('ACCOUNTING.SEAT_GAP.NOT_FOUND', 404, 'Physical seat record not found.'),
          (k) => `ERR:${k}`,
        ),
      ).toBe('Physical seat record not found.');
    }
  });

  it('normalizes enquiries without inventing defaults and validates CSV export payloads', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: [
        {
          id: 'lead-nulls',
          name: null,
          phone: null,
          preferredShift: null,
          preferredFloor: null,
          budget: null,
          status: 'FOLLOW_UP',
          enquiryDate: null,
          createdAt: '2026-04-12T10:00:00Z',
        },
      ],
    });
    const leads = await fetchManagerSeatGapEnquiries();
    expect(leads.success).toBe(true);
    if (leads.success) {
      expect(leads.data[0].name).toBe('');
      expect(leads.data[0].preferredShift).toBe('');
      expect(leads.data[0].inquiryDate).toBe('2026-04-12');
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
    if (csv.success) expect(csv.data.filename).toBe('seat-gap.csv');
  });

  it('validates shift-level BE rows without mapping vacantSeats->gapDays or ratio->lastOccupied', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-shift',
      data: [
        {
          shiftId: '550e8400-e29b-41d4-a716-446655440301',
          shiftName: 'Morning',
          timing: '06:00 - 12:00',
          totalCapacity: 20,
          occupiedSeats: 25,
          vacantSeats: 0,
          overbookedCount: 5,
          occupancyPct: 125,
          unassignedBranchSeats: 2,
          revenueGapMinor: 0,
          currency: 'INR',
          status: 'vacant',
        },
      ],
    });
    const res = await fetchManagerSeatGapReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].gapDays).toBe(0);
      expect(res.data[0].lastOccupied).toBe('');
      expect(res.data[0].overbookedCount).toBe(5);
      expect(res.data[0].occupancyPct).toBe(125);
      expect(res.data[0].unassignedBranchSeats).toBe(2);
    }
  });

  it('forwards PATCH idempotencyKey on status toggle', async () => {
    const rowId = '550e8400-e29b-41d4-a716-446655440099';
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Updated',
      requestId: 'req-5',
      data: { id: rowId, status: 'maintenance' },
    });
    const updated = await updateManagerSeatGapStatus(rowId, 'maintenance', 'idem-seat-gap-1');
    expect(updated.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.UPDATE_STATUS(rowId),
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-seat-gap-1' }),
    );
  });
});
