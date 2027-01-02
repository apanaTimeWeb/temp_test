import {
  exportManagerDailySettlementsReport,
  fetchManagerDailySettlementKpis,
  fetchManagerDailySettlements,
  settleManagerDailyShift,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.api';
import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/config/manager_accounts_daily_settlement.url_config';
import { SETTLEMENT_STATUS_VALUES } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/mocks/scenarios/manager_accounts_daily_settlement.scenarios';
import { resolveSettlementErrorMessage } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementHelpers';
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

describe('manager_accounts_daily_settlement.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates daily settlements list via Zod schema and preserves UUID IDs', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.populated,
    });

    const res = await fetchManagerDailySettlements('2026-04-12');
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(2);
      expect(res.data[0].id).toBe('11111111-1111-4111-8111-111111111101');
      expect(res.data[1].id).toBe('11111111-1111-4111-8111-111111111102');
      expect(res.data[0].shift).toBe('Morning');
      expect(res.data[0].status).toBe('pending');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.LIST}?date=2026-04-12`,
      { method: 'GET' },
    );
  });

  it('clamps query limit to backend DTO ceiling (<=100)', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-lim',
      data: [],
    });

    await fetchManagerDailySettlements({ date: '2026-04-12', limit: 500, page: 2, branchId: 'br-1' });
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.LIST}?date=2026-04-12&branchId=br-1&page=2&limit=100`,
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

    const res = await fetchManagerDailySettlements('2026-04-12');
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('normalizes thrown ApiResponseError into typed ApiFailure', async () => {
    mockApiFetch.mockRejectedValueOnce(
      new apiModule.ApiResponseError('Forbidden resource', {
        statusCode: 403,
        errorCode: 'AUTH.FORBIDDEN',
        requestId: 'req-403',
      }),
    );

    const res = await fetchManagerDailySettlements('2026-04-12');
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(403);
      expect(res.errorCode).toBe('AUTH.FORBIDDEN');
      expect(res.message).toBe('Forbidden resource');
    }
  });

  it('normalizes thrown non-envelope error into NETWORK_ERROR without raw message leak', async () => {
    mockApiFetch.mockRejectedValueOnce(new Error('secret internal stack detail'));

    const res = await fetchManagerDailySettlements('2026-04-12');
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('NETWORK_ERROR');
      expect(res.message).toBe('');
    }
  });

  it('forwards mandatory idempotencyKey on settleManagerDailyShift', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Settled',
      requestId: 'req-2',
      data: { ...MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.populated[0], status: 'SETTLED' },
    });

    const res = await settleManagerDailyShift(
      'Morning',
      { branchId: 'br-1', settlementDate: '2026-04-12', actualHandoverCashMinor: 4500 },
      'idem-settle-1',
    );
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.status).toBe('settled');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.SETTLE('Morning'),
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-settle-1' }),
    );
  });

  it('maps DISCREPANCY_FLAGGED status to variance bucket and preserves rawStatus', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'MANAGER.DAILY_SETTLEMENTS_LISTED',
      requestId: 'req-var-1',
      data: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          shiftName: 'Night',
          openingCashMinor: 10000,
          cashCollectedMinor: 20000,
          upiCollectedMinor: 5000,
          expensesPaidMinor: 1000,
          expectedClosingCashMinor: 29000,
          actualHandoverCashMinor: 25000,
          differenceMinor: -4000,
          status: 'DISCREPANCY_FLAGGED',
        },
      ],
    });
    const listRes = await fetchManagerDailySettlements('2026-04-12');
    expect(listRes.success).toBe(true);
    if (listRes.success) {
      expect(listRes.data[0].status).toBe('variance');
      expect(listRes.data[0].rawStatus).toBe('DISCREPANCY_FLAGGED');
      expect(listRes.data[0].differenceMinor).toBe(-4000);
    }
  });

  it('validates KPIs including pendingCount/settledCount and CSV export payloads', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: {
        totalCashCollectedMinor: 730000,
        totalUpiCollectedMinor: 510000,
        totalExpensesMinor: 60000,
        netExpectedCashMinor: 670000,
        pendingCount: 1,
        settledCount: 2,
      },
    });
    const kpis = await fetchManagerDailySettlementKpis('2026-04-12');
    expect(kpis.success).toBe(true);
    if (kpis.success) {
      expect(kpis.data.pendingCount).toBe(1);
      expect(kpis.data.settledCount).toBe(2);
    }

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: { filename: 'settlements.csv', csv: 'shift,status\nMorning,pending', count: 1 },
    });
    const csv = await exportManagerDailySettlementsReport('2026-04-12');
    expect(csv.success).toBe(true);
  });

  it('maps backend errorCodes and blocks raw i18n keys in resolveSettlementErrorMessage', () => {
    const t = (key: string) => `localized:${key}`;
    expect(
      resolveSettlementErrorMessage(
        'ACCOUNTING.DAILY_SETTLEMENT.ALREADY_APPROVED',
        409,
        'errors.manager_accounting_daily_settlement.alreadyApproved',
        t,
        'SETTLE_FAILED',
      ),
    ).toBe('localized:ALREADY_APPROVED');
    expect(
      resolveSettlementErrorMessage(
        'UNKNOWN_CODE',
        500,
        'errors.manager_accounting_daily_settlement.transactionFailed',
        t,
        'SETTLE_FAILED',
      ),
    ).toBe('localized:SETTLE_FAILED');
    expect(
      resolveSettlementErrorMessage(
        'ACCOUNTING.DAILY_SETTLEMENT.FORBIDDEN',
        403,
        'Requested branchId is outside JWT branch scope.',
        t,
        'LOAD_FAILED',
      ),
    ).toBe('Requested branchId is outside JWT branch scope.');
    expect(SETTLEMENT_STATUS_VALUES).toContain('PENDING_APPROVAL');
    expect(SETTLEMENT_STATUS_VALUES).toContain('DISCREPANCY_FLAGGED');
  });
});
