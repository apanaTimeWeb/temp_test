import { MANAGER_ACCOUNTS_EXPENSES_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/config/manager_accounts_expenses.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerExpenses() {
  return apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.LIST, { method: 'GET' });
}

export async function createManagerExpense(body: unknown) {
  return apiFetch<Record<string, unknown>>(MANAGER_ACCOUNTS_EXPENSES_API.CREATE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(body),
  });
}

export async function deleteManagerExpense(id: string) {
  return apiFetch<unknown>(MANAGER_ACCOUNTS_EXPENSES_API.DELETE(id), {
    method: 'DELETE',
  });
}
