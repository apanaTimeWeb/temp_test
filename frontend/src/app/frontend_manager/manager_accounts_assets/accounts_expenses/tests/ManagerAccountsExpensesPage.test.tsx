import ManagerAccountsExpensesPage from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_views/ManagerAccountsExpensesPage';
import { MANAGER_ACCOUNTS_EXPENSES_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/config/manager_accounts_expenses.url_config';
import { MANAGER_ACCOUNTS_EXPENSES_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/mocks/scenarios/manager_accounts_expenses.scenarios';
import { ManagerAccountsExpensesHarness } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/tests/harness/ManagerAccountsExpensesHarness';
import * as apiModule from '@/lib/api';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    apiFetch: vi.fn(),
    createIdempotencyKey: vi.fn(() => '550e8400-e29b-41d4-a716-44665544aaaa'),
  };
});

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => ({ id: 'mgr-1', tenantId: 'lib-1', branchId: 'br-1', role: 'MANAGER' }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('ManagerAccountsExpensesPage integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('renders populated rows, opens delete confirmation modal (no single-click delete), and calls DELETE with UUIDv4 + idempotencyKey', async () => {
    mockApiFetch.mockImplementation(async (endpoint: string, options?: { method?: string }) => {
      if (endpoint.includes('/branch-context')) {
        return { success: true, message: 'OK', requestId: 'r-br', data: { branchId: 'br-1' } };
      }
      if (options?.method === 'DELETE') {
        return { success: true, message: 'Deleted', requestId: 'r-del', data: { deleted: true } };
      }
      if (endpoint.includes('/export-csv')) {
        return { success: true, message: 'OK', requestId: 'r-csv', data: { filename: 'branch.csv', csv: 'a,b\n1,2', count: 2 } };
      }
      return {
        success: true,
        message: 'OK',
        requestId: 'r-list',
        data: MANAGER_ACCOUNTS_EXPENSES_SCENARIOS.populated,
      };
    });

    render(
      <ManagerAccountsExpensesHarness>
        <ManagerAccountsExpensesPage view="ledger" id="exp-view" />
      </ManagerAccountsExpensesHarness>,
    );

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Electricity Bill')).toBeInTheDocument();
    expect(within(table).getByText('Housekeeping Supplies')).toBeInTheDocument();

    // Clicking delete opens confirmation modal first, does NOT immediately DELETE
    const delButtons = within(table).getAllByRole('button', { name: /Delete expense voucher/i });
    fireEvent.click(delButtons[0]);
    expect(await screen.findByText(/Confirm Expense Deletion/i)).toBeInTheDocument();
    expect(mockApiFetch.mock.calls.some((call) => call[1]?.method === 'DELETE')).toBe(false);

    // Confirming delete invokes backend UUIDv4 DELETE with Idempotency-Key
    fireEvent.click(screen.getByRole('button', { name: /Delete Voucher/i }));
    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        MANAGER_ACCOUNTS_EXPENSES_API.DELETE('550e8400-e29b-41d4-a716-446655440101'),
        { method: 'DELETE', idempotencyKey: '550e8400-e29b-41d4-a716-44665544aaaa' },
      );
    });
  });

  it('renders localized empty state when API returns zero rows', async () => {
    mockApiFetch.mockImplementation(async (endpoint: string) => {
      if (endpoint.includes('/branch-context')) {
        return { success: true, message: 'OK', requestId: 'r-br', data: { branchId: 'br-1' } };
      }
      return MANAGER_ACCOUNTS_EXPENSES_SCENARIOS.EMPTY_DATA;
    });

    render(
      <ManagerAccountsExpensesHarness>
        <ManagerAccountsExpensesPage />
      </ManagerAccountsExpensesHarness>,
    );

    expect(await screen.findByTestId('manager-accounts-expenses-empty-state')).toBeInTheDocument();
  });

  it('shows safe error banner with retry button on 500 error', async () => {
    mockApiFetch.mockImplementation(async (endpoint: string) => {
      if (endpoint.includes('/branch-context')) {
        return { success: true, message: 'OK', requestId: 'r-br', data: { branchId: 'br-1' } };
      }
      return MANAGER_ACCOUNTS_EXPENSES_SCENARIOS.SERVER_500_ERROR;
    });

    render(
      <ManagerAccountsExpensesHarness>
        <ManagerAccountsExpensesPage />
      </ManagerAccountsExpensesHarness>,
    );

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });

  it('renders Hindi locale strings accurately', async () => {
    mockApiFetch.mockImplementation(async (endpoint: string) => {
      if (endpoint.includes('/branch-context')) {
        return { success: true, message: 'OK', requestId: 'r-br', data: { branchId: 'br-1' } };
      }
      return MANAGER_ACCOUNTS_EXPENSES_SCENARIOS.ACTIVE_RECORDS;
    });

    render(
      <ManagerAccountsExpensesHarness locale="hi">
        <ManagerAccountsExpensesPage />
      </ManagerAccountsExpensesHarness>,
    );

    expect(await screen.findByRole('heading', { name: 'खर्च रजिस्टर' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'खर्च जोड़ें' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'सर्वर CSV' })).toBeInTheDocument();
  });
});
