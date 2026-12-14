import {
  exportManagerDailySettlementsReport,
  fetchManagerDailySettlementKpis,
  fetchManagerDailySettlements,
  settleManagerDailyShift,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.api';
import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/config/manager_accounts_daily_settlement.url_config';
import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/mocks/scenarios/manager_accounts_daily_settlement.scenarios';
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

  it('validates daily settlements list via Zod schema', async () => {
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
      expect(res.data[0].shift).toBe('Morning');
      expect(res.data[0].status).toBe('pending');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.LIST}?date=2026-04-12`,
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

  it('forwards mandatory idempotencyKey on settleManagerDailyShift', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Settled',
      requestId: 'req-2',
      data: { ...MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.populated[0], status: 'settled' },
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

  it('validates KPIs and CSV export payloads', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: { totalCashCollected: 7300, totalUpiCollected: 5100, totalExpenses: 600, netClosingBalance: 12800 },
    });
    const kpis = await fetchManagerDailySettlementKpis('2026-04-12');
    expect(kpis.success).toBe(true);

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: { filename: 'settlements.csv', csv: 'shift,status\nMorning,pending', count: 1 },
    });
    const csv = await exportManagerDailySettlementsReport('2026-04-12');
    expect(csv.success).toBe(true);
  });
});
