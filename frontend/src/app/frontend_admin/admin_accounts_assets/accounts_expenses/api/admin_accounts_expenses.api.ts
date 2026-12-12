import { ADMIN_ACCOUNTS_EXPENSES_API } from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/config/admin_accounts_expenses.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminExpenses(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_ACCOUNTS_EXPENSES_API.LIST}${qs}`, { method: 'GET' });
}

export async function createAdminExpense(
  body: {
    branchId?: string;
    expenseDate: string;
    categoryName: string;
    description: string;
    amountMinor: number;
    paidBy: string;
    mode: 'CASH' | 'UPI' | 'CARD' | 'BANK';
    notes?: string;
    isPettyCashRequest?: boolean;
  },
  idempotencyKey?: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_ACCOUNTS_EXPENSES_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function updateAdminExpenseApproval(
  id: string,
  body: { status: 'APPROVED' | 'REJECTED'; rejectionReason?: string },
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(`${ADMIN_ACCOUNTS_EXPENSES_API.LIST}/${encodeURIComponent(id)}/approval`, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
