import { MANAGER_ACCOUNTS_EXPENSES_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/config/manager_accounts_expenses.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerExpensesBranchInfo() {
  return apiFetch<Record<string, unknown>>(MANAGER_ACCOUNTS_EXPENSES_API.BRANCH_INFO, { method: 'GET' });
}

export async function fetchManagerExpenses() {
  return apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.LIST, { method: 'GET' });
}

export async function createManagerExpense(body: unknown, idempotencyKey?: string) {
  return apiFetch<Record<string, unknown>>(MANAGER_ACCOUNTS_EXPENSES_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function deleteManagerExpense(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}
