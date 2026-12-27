import '@testing-library/jest-dom/vitest';
import ManagerAccountsDailySettlementPage from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementPage';
import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/mocks/scenarios/manager_accounts_daily_settlement.scenarios';
import { ManagerAccountsDailySettlementHarness } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/tests/harness/ManagerAccountsDailySettlementHarness';
import hiMessages from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/locales/manager_accounts_daily_settlement_domain_hi.json';
import * as apiModule from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const replaceMock = vi.fn();
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('horizon=today'),
  useRouter: () => ({ replace: replaceMock }),
  usePathname: () => '/frontend_manager/manager_accounts_assets/accounts_daily_settlement',
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock(
  '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.api',
  () => ({
    fetchManagerDailySettlements: vi.fn(),
    fetchManagerDailySettlementKpis: vi.fn(),
    fetchManagerDailySettlementShifts: vi.fn().mockResolvedValue({ success: true, message: 'OK', requestId: 'r-sh', data: [] }),
    settleManagerDailyShift: vi.fn(),
    exportManagerDailySettlementsReport: vi.fn(),
  }),
);

const mockList = vi.mocked(apiModule.fetchManagerDailySettlements);
const mockKpis = vi.mocked(apiModule.fetchManagerDailySettlementKpis);
const mockExport = vi.mocked(apiModule.exportManagerDailySettlementsReport);

describe('ManagerAccountsDailySettlementPage integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockKpis.mockResolvedValue({
      success: true,
      message: 'OK',
      requestId: 'req-kpi-1',
      data: {
        totalCashCollected: 730000,
        totalUpiCollected: 510000,
        totalCardCollected: 0,
        totalBankCollected: 0,
        totalExpenses: 60000,
        netClosingBalance: 1280000,
        pendingCount: 1,
        pendingApprovalCount: 1,
        discrepancyCount: 0,
        settledCount: 1,
        currency: 'INR',
      },
    });
  });

  it('renders populated entries, filters by status pill, and triggers server CSV export', async () => {
    mockList.mockResolvedValue(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.ACTIVE_RECORDS.envelope);
    mockExport.mockResolvedValue({
      success: true,
      message: 'OK',
      requestId: 'req-csv-1',
      data: { filename: 'settlements.csv', csv: 'Date,Shift\n2026-12-19,Morning', count: 1 },
    });

    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementPage />
      </ManagerAccountsDailySettlementHarness>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Morning').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Evening').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: /Pending Verification/i }));
    await waitFor(() => {
      const table = screen.getByRole('table');
      expect(within(table).getByText('Morning')).toBeInTheDocument();
      expect(within(table).queryByText('Evening')).not.toBeInTheDocument();
    });

    const exportBtns = screen.getAllByRole('button', { name: /Export CSV/i });
    fireEvent.click(exportBtns[0]!);
    await waitFor(() => expect(mockExport).toHaveBeenCalledTimes(1));
  });

  it('renders empty state when backend returns zero rows', async () => {
    mockList.mockResolvedValue(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.EMPTY_DATA.envelope);

    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementPage />
      </ManagerAccountsDailySettlementHarness>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('manager_accounts_daily_settlement-empty-state')).toBeInTheDocument();
    });
  });

  it('renders safe error state and retries when backend returns 500 failure', async () => {
    mockList.mockResolvedValueOnce(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.SERVER_500_ERROR.envelope);
    mockList.mockResolvedValueOnce(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.ACTIVE_RECORDS.envelope);

    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementPage />
      </ManagerAccountsDailySettlementHarness>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    await waitFor(() => {
      expect(screen.getAllByText('Morning').length).toBeGreaterThan(0);
    });
  });

  it('renders Hindi UI copy cleanly when locale is hi', async () => {
    mockList.mockResolvedValue(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.EMPTY_DATA.envelope);
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

    render(
      <QueryClientProvider client={qc}>
        <NextIntlClientProvider locale="hi" messages={hiMessages}>
          <ManagerAccountsDailySettlementPage />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'दैनिक निपटान' })).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: /CSV निर्यात करें/i }).length).toBeGreaterThan(0);
    });
  });

  it('renders KPI error banner with retry when KPI endpoint fails independently', async () => {
    mockList.mockResolvedValue(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.ACTIVE_RECORDS.envelope);
    mockKpis.mockResolvedValueOnce(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.SERVER_500_ERROR.envelope);

    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementPage />
      </ManagerAccountsDailySettlementHarness>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getAllByText('Morning').length).toBeGreaterThan(0);
    });
  });

  it('preserves real backend zero KPI counts without falling back to row counts', async () => {
    mockList.mockResolvedValue(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS.ACTIVE_RECORDS.envelope);
    mockKpis.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-kpi-zero',
      data: {
        totalCashCollected: 0,
        totalUpiCollected: 0,
        totalCardCollected: 0,
        totalBankCollected: 0,
        totalExpenses: 0,
        netClosingBalance: 0,
        pendingCount: 0,
        pendingApprovalCount: 0,
        discrepancyCount: 0,
        settledCount: 0,
        currency: 'INR',
      },
    });

    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementPage />
      </ManagerAccountsDailySettlementHarness>,
    );

    await waitFor(() => {
      const cashCard = screen.getByRole('button', { name: /Cash Collected/i });
      const netCard = screen.getByRole('button', { name: /Expected cash drawer closing balance/i });
      expect(cashCard).toHaveTextContent('0');
      expect(cashCard).not.toHaveTextContent('1');
      expect(netCard).toHaveTextContent('0');
      expect(netCard).not.toHaveTextContent('1');
    });
  });
});
