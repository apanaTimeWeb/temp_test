import { MANAGER_ACCOUNTS_EXPENSES_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/config/manager_accounts_expenses.url_config';
import {
  ManagerExpenseItemSchema,
  ManagerExpensesBranchInfoSchema,
  ManagerExpensesExportCsvSchema,
  ManagerExpensesListSchema,
  type ManagerExpensesBranchInfo,
  type ManagerExpensesExportCsvResult,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/schemas/ManagerAccountsExpensesApiSchema';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from expenses service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export async function fetchManagerExpensesBranchInfo(): Promise<ApiResponse<ManagerExpensesBranchInfo>> {
  const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.BRANCH_INFO, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerExpensesBranchInfoSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerExpensesBranchInfo>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerExpenses(): Promise<ApiResponse<Expense[]>> {
  const res = await apiFetch<unknown>(`${MANAGER_ACCOUNTS_EXPENSES_API.LIST}?limit=100`, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerExpensesListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<Expense[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function createManagerExpense(
  body: unknown,
  idempotencyKey: string,
): Promise<ApiResponse<Expense>> {
  const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerExpenseItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<Expense>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function deleteManagerExpense(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ deleted?: boolean } | Expense>> {
  const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) return res;
  return { ...res, data: (res.data ?? { deleted: true }) as { deleted?: boolean } };
}

export async function exportManagerExpensesReport(): Promise<ApiResponse<ManagerExpensesExportCsvResult>> {
  const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.EXPORT_CSV, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerExpensesExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerExpensesExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
