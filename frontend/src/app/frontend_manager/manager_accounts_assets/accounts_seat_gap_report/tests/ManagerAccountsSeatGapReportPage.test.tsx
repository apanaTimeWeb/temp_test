import ManagerAccountsSeatGapReportPage from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportPage';
import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/config/manager_accounts_seat_gap_report.url_config';
import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/mocks/scenarios/manager_accounts_seat_gap_report.scenarios';
import { ManagerAccountsSeatGapReportHarness } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/tests/harness/ManagerAccountsSeatGapReportHarness';
import * as apiModule from '@/lib/api';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    apiFetch: vi.fn(),
    createIdempotencyKey: vi.fn(() => '550e8400-e29b-41d4-a716-44665544bbbb'),
  };
});

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => ({ id: 'mgr-1', tenantId: 'lib-1', branchId: 'br-1', role: 'MANAGER' }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('ManagerAccountsSeatGapReportPage integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('renders populated rows, toggles seat status via PATCH with idempotencyKey, and triggers server CSV export', async () => {
    mockApiFetch.mockImplementation(async (endpoint: string, options?: { method?: string }) => {
      if (options?.method === 'PATCH') {
        return { success: true, message: 'Updated', requestId: 'r-patch', data: { id: '550e8400-e29b-41d4-a716-446655440201', status: 'maintenance' } };
      }
      if (endpoint.includes('/export-csv')) {
        return { success: true, message: 'OK', requestId: 'r-csv', data: { filename: 'gaps.csv', csv: 'seat\nA-12', count: 2 } };
      }
      return MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS.ACTIVE_RECORDS;
    });

    render(
      <ManagerAccountsSeatGapReportHarness>
        <ManagerAccountsSeatGapReportPage view="report" id="sgr-1" />
      </ManagerAccountsSeatGapReportHarness>,
    );

    const table = await screen.findByRole('table');
    expect(within(table).getByText('A-12')).toBeInTheDocument();
    expect(within(table).getByText('B-04')).toBeInTheDocument();

    fireEvent.click(within(table).getAllByRole('button', { name: /Service/i })[0]);
    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.UPDATE_STATUS('550e8400-e29b-41d4-a716-446655440201'),
        expect.objectContaining({ method: 'PATCH', idempotencyKey: '550e8400-e29b-41d4-a716-44665544bbbb' }),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /Server CSV/i }));
    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        expect.stringContaining(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.EXPORT_CSV),
        { method: 'GET' },
      );
    });
  });

  it('renders localized empty state when API returns zero rows', async () => {
    mockApiFetch.mockResolvedValueOnce(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS.EMPTY_DATA);
    render(
      <ManagerAccountsSeatGapReportHarness>
        <ManagerAccountsSeatGapReportPage />
      </ManagerAccountsSeatGapReportHarness>,
    );
    expect(await screen.findByTestId('manager_accounts_seat_gap_report-empty-state')).toBeInTheDocument();
  });

  it('renders safe error alert with retry on 500 error', async () => {
    mockApiFetch.mockResolvedValueOnce(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS.SERVER_500_ERROR);
    render(
      <ManagerAccountsSeatGapReportHarness>
        <ManagerAccountsSeatGapReportPage />
      </ManagerAccountsSeatGapReportHarness>,
    );
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });

  it('renders Hindi locale accurately', async () => {
    mockApiFetch.mockResolvedValueOnce(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS.ACTIVE_RECORDS);
    render(
      <ManagerAccountsSeatGapReportHarness locale="hi">
        <ManagerAccountsSeatGapReportPage />
      </ManagerAccountsSeatGapReportHarness>,
    );
    expect(await screen.findByRole('heading', { name: 'सीट खाली रहने की रिपोर्ट' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'सर्वर CSV' })).toBeInTheDocument();
  });
});
