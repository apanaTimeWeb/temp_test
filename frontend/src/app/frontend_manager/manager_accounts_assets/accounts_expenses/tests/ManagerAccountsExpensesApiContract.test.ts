import {
  createManagerExpense,
  deleteManagerExpense,
  exportManagerExpensesReport,
  fetchManagerExpenses,
  fetchManagerExpensesBranchInfo,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.api';
import { MANAGER_ACCOUNTS_EXPENSES_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/config/manager_accounts_expenses.url_config';
import { MANAGER_ACCOUNTS_EXPENSES_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/mocks/scenarios/manager_accounts_expenses.scenarios';
import {
  ExpensesDomainError,
  resolveExpensesErrorMessage,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesErrorHelpers';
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

describe('manager_accounts_expenses.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend expense rows via Zod schema on fetchManagerExpenses', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_ACCOUNTS_EXPENSES_SCENARIOS.backendRows,
    });

    const res = await fetchManagerExpenses();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].id).toBe(401);
      expect(res.data[0].backendId).toBe('401');
      expect(res.data[0].date).toBe('2026-04-12');
      expect(res.data[0].category).toBe('Maintenance');
      expect(res.data[0].amount).toBe(1500);
      expect(res.data[0].mode).toBe('cash');
    }
  });

  it('returns INVALID_RESPONSE_SCHEMA when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: { bad: true },
    });

    const res = await fetchManagerExpenses();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('normalizes thrown ApiResponseError without uncaught rejection and preserves 4xx message', async () => {
    mockApiFetch.mockRejectedValueOnce(
      new apiModule.ApiResponseError('Only the creator or an admin may delete this pending expense.', {
        errorCode: 'ACCOUNTING.EXPENSE.FORBIDDEN',
        statusCode: 403,
        requestId: 'req-403',
      }),
    );

    const res = await fetchManagerExpenses();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(403);
      expect(res.errorCode).toBe('ACCOUNTING.EXPENSE.FORBIDDEN');
      expect(res.message).toBe('Only the creator or an admin may delete this pending expense.');
      expect(
        resolveExpensesErrorMessage(new ExpensesDomainError(res.errorCode, res.statusCode, res.message), (k) => `ERR:${k}`),
      ).toBe('Only the creator or an admin may delete this pending expense.');
    }
  });

  it('forwards mandatory idempotencyKey on createManagerExpense and deleteManagerExpense', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Created',
      requestId: 'req-2',
      data: MANAGER_ACCOUNTS_EXPENSES_SCENARIOS.backendRows[0],
    });
    const created = await createManagerExpense(
      {
        categoryName: 'Maintenance',
        description: 'AC Filter Service',
        amountMinor: 1500,
        mode: 'CASH',
        voucherNo: 'V-401',
      },
      'idem-exp-create-1',
    );
    expect(created.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_ACCOUNTS_EXPENSES_API.CREATE,
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-exp-create-1' }),
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Deleted',
      requestId: 'req-3',
      data: { id: '550e8400-e29b-41d4-a716-446655440001', deleted: true },
    });
    const deleted = await deleteManagerExpense('550e8400-e29b-41d4-a716-446655440001', 'idem-exp-del-2');
    expect(deleted.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_ACCOUNTS_EXPENSES_API.DELETE('550e8400-e29b-41d4-a716-446655440001'),
      { method: 'DELETE', idempotencyKey: 'idem-exp-del-2' },
    );
  });

  it('validates CSV export payload and clamps query limit <= 100', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-limit',
      data: [],
    });
    await fetchManagerExpenses({ limit: 500 });
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_ACCOUNTS_EXPENSES_API.LIST}?limit=100`,
      { method: 'GET' },
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: { filename: 'expenses.csv', csv: 'id,amount\n401,1500', count: 1 },
    });

    const res = await exportManagerExpensesReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('expenses.csv');
      expect(res.data.count).toBe(1);
    }
  });

  it('derives bank_direct source, preserves empty paidBy instead of inventing Manager, and accepts nullable branchId', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-5',
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440001',
          expenseDate: '2026-04-12',
          categoryName: 'Electricity',
          description: 'Power Bill',
          amountMinor: 250000,
          paidBy: null,
          mode: 'UPI',
          isPettyCashRequest: false,
        },
      ],
    });
    const listRes = await fetchManagerExpenses();
    expect(listRes.success).toBe(true);
    if (listRes.success) {
      expect(listRes.data[0].source).toBe('bank_direct');
      expect(listRes.data[0].paidBy).toBe('');
      expect(listRes.data[0].backendId).toBe('550e8400-e29b-41d4-a716-446655440001');
    }

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-6',
      data: { branchId: null },
    });
    const branchRes = await fetchManagerExpensesBranchInfo();
    expect(branchRes.success).toBe(true);
    if (branchRes.success) {
      expect(branchRes.data.branchId).toBeNull();
    }
  });
});
