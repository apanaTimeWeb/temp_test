import {
  createManagerExpense,
  deleteManagerExpense,
  exportManagerExpensesReport,
  fetchManagerExpenses,
  fetchManagerExpensesBranchInfo,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.api';
import { MANAGER_ACCOUNTS_EXPENSES_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/config/manager_accounts_expenses.url_config';
import { MANAGER_ACCOUNTS_EXPENSES_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/mocks/scenarios/manager_accounts_expenses.scenarios';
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
      expect(res.data[0].date).toBe('2026-04-12');
      expect(res.data[0].category).toBe('Maintenance');
      expect(res.data[0].amount).toBe(1500);
      expect(res.data[0].mode).toBe('cash');
    }
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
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

  it('forwards mandatory idempotencyKey on createManagerExpense and deleteManagerExpense', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Created',
      requestId: 'req-2',
      data: MANAGER_ACCOUNTS_EXPENSES_SCENARIOS.backendRows[0],
    });
    const created = await createManagerExpense({ description: 'AC Filter Service' }, 'idem-exp-create-1');
    expect(created.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_ACCOUNTS_EXPENSES_API.CREATE,
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-exp-create-1' }),
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Deleted',
      requestId: 'req-3',
      data: { deleted: true },
    });
    const deleted = await deleteManagerExpense('401', 'idem-exp-del-2');
    expect(deleted.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_ACCOUNTS_EXPENSES_API.DELETE('401'),
      { method: 'DELETE', idempotencyKey: 'idem-exp-del-2' },
    );
  });

  it('validates CSV export payload on exportManagerExpensesReport', async () => {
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

  it('derives bank_direct source from isPettyCashRequest=false and accepts nullable branchId', async () => {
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
      expect(listRes.data[0].paidBy).toBe('Manager');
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
