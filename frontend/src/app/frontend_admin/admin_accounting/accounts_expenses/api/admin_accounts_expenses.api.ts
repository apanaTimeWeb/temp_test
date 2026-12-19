import { ADMIN_ACCOUNTS_EXPENSES_API } from '@/app/frontend_admin/admin_accounting/accounts_expenses/config/admin_accounts_expenses.url_config';
import { ADMIN_ACCOUNTING_EXPENSE_CATEGORIES } from '@/app/frontend_admin/admin_accounting/accounts_expenses/constants/admin_accounts_expenses.constants';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { AdminAccountingExpenseRecordSchema } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { ApiResponseError, type ApiFailure } from '@/lib/apiSchema';
import { z } from 'zod';

function throwExpenseApiError(res: ApiFailure, fallback: string): never {
  throw new ApiResponseError(res.message || fallback, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
    validationErrors: res.validationErrors,
  });
}

const RawBackendExpenseRowSchema = z.record(z.unknown());
const RawBackendExpenseListPayloadSchema = z.union([
  z.array(RawBackendExpenseRowSchema),
  z.object({ items: z.array(RawBackendExpenseRowSchema) }).passthrough(),
]);

const VALID_CATEGORIES = new Set<string>(ADMIN_ACCOUNTING_EXPENSE_CATEGORIES);

function normalizeCategory(raw: unknown): AdminAccountingExpense['category'] {
  const val = String(raw ?? 'Miscellaneous');
  return VALID_CATEGORIES.has(val) ? (val as AdminAccountingExpense['category']) : 'Miscellaneous';
}

function normalizeMode(raw: unknown): AdminAccountingExpense['mode'] {
  const val = String(raw ?? 'cash').toLowerCase();
  if (val === 'upi' || val === 'card' || val === 'bank') return val;
  if (val === 'bank_transfer') return 'bank';
  return 'cash';
}

function normalizeDate(raw: unknown): string {
  const iso = String(raw ?? '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : new Date().toISOString().slice(0, 10);
}

export interface NormalizedExpenseRowResult {
  expense: AdminAccountingExpense;
  backendId: string;
}

export function normalizeBackendExpenseRow(row: Record<string, unknown>, idx: number): NormalizedExpenseRowResult | null {
  const backendId = String(row.id ?? idx + 1);
  const numericId = Number.isFinite(Number(row.id)) && Number(row.id) > 0 ? Number(row.id) : idx + 1;
  const rawStatus = String(row.status ?? 'APPROVED');
  const status: AdminAccountingExpense['status'] =
    rawStatus === 'PENDING_APPROVAL' || rawStatus === 'REJECTED' ? rawStatus : 'APPROVED';
  const amountMinor = Number(row.amountMinor ?? row.amount ?? 0);
  if (!Number.isFinite(amountMinor) || amountMinor <= 0) return null;

  const candidate: AdminAccountingExpense = {
    id: numericId,
    backendId,
    branchId: typeof row.branchId === 'string' ? row.branchId : undefined,
    date: normalizeDate(row.expenseDate ?? row.date),
    category: normalizeCategory(row.categoryName ?? row.category),
    description: String(row.description ?? '').trim() || 'Operational Expense',
    amount: Math.round(amountMinor),
    paidBy: String(row.paidBy ?? row.requestedBy ?? '').trim() || '—',
    mode: normalizeMode(row.mode),
    notes: String(row.notes ?? ''),
    status,
    branchName: typeof row.branchName === 'string' ? row.branchName : undefined,
    requestedBy: typeof row.requestedBy === 'string' ? row.requestedBy : undefined,
    vendorName: typeof row.vendorName === 'string' ? row.vendorName : undefined,
    voucherNo: typeof row.voucherNo === 'string' ? row.voucherNo : undefined,
    receiptUrl: typeof row.receiptUrl === 'string' ? row.receiptUrl : null,
    isPettyCashRequest: Boolean(row.isPettyCashRequest),
    rejectionReason: typeof row.rejectionReason === 'string' ? row.rejectionReason : null,
    approvedBy: typeof row.approvedBy === 'string' ? row.approvedBy : null,
    approvedAt: typeof row.approvedAt === 'string' ? row.approvedAt : null,
  };

  const parsed = AdminAccountingExpenseRecordSchema.safeParse(candidate);
  return parsed.success ? { expense: parsed.data, backendId } : null;
}

export async function fetchAdminExpenses(params?: {
  branchId?: string;
  status?: string;
  category?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}): Promise<{ expenses: AdminAccountingExpense[]; backendIdsByRowId: Record<number, string> }> {
  const sp = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all') sp.set('branchId', params.branchId);
  if (params?.status && params.status !== 'all') sp.set('status', params.status);
  if (params?.category && params.category !== 'all') sp.set('categoryName', params.category);
  if (params?.search?.trim()) sp.set('search', params.search.trim());
  if (params?.startDate) sp.set('startDate', params.startDate);
  if (params?.endDate) sp.set('endDate', params.endDate);
  if (params?.page) sp.set('page', String(params.page));
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString() ? `?${sp.toString()}` : '';

  const res = await apiFetch<unknown>(`${ADMIN_ACCOUNTS_EXPENSES_API.LIST}${qs}`, { method: 'GET' });
  if (!res.success) throwExpenseApiError(res, 'Failed to load expenses');

  const parsedPayload = RawBackendExpenseListPayloadSchema.safeParse(res.data);
  if (!parsedPayload.success) {
    throw new Error('Invalid expense ledger response format from server.');
  }

  const rawRows = Array.isArray(parsedPayload.data)
    ? parsedPayload.data
    : parsedPayload.data.items;

  const expenses: AdminAccountingExpense[] = [];
  const backendIdsByRowId: Record<number, string> = {};
  rawRows.forEach((row, idx) => {
    const normalized = normalizeBackendExpenseRow(row, idx);
    if (normalized) {
      expenses.push(normalized.expense);
      backendIdsByRowId[normalized.expense.id] = normalized.backendId;
    }
  });

  return { expenses, backendIdsByRowId };
}

export interface CreateAdminExpenseInput {
  branchId: string;
  expenseDate: string;
  categoryName: string;
  description: string;
  amountMinor: number;
  paidBy?: string;
  mode: 'CASH' | 'UPI' | 'CARD' | 'BANK';
  vendorName?: string;
  notes?: string;
  isPettyCashRequest?: boolean;
}

export async function createAdminExpense(
  body: CreateAdminExpenseInput,
  idempotencyKey?: string,
) {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_ACCOUNTS_EXPENSES_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  if (!res.success) throwExpenseApiError(res, 'Failed to save expense');
  return res.data;
}

export async function updateAdminExpenseApproval(
  id: string,
  body: { status: 'APPROVED' | 'REJECTED'; rejectionReason?: string },
  idempotencyKey?: string,
) {
  const res = await apiFetch<unknown>(ADMIN_ACCOUNTS_EXPENSES_API.APPROVAL(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  if (!res.success) throwExpenseApiError(res, 'Failed to update expense approval');
  return res.data;
}

export async function deleteAdminExpense(
  id: string,
  idempotencyKey?: string,
) {
  const res = await apiFetch<{ id: string }>(ADMIN_ACCOUNTS_EXPENSES_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  if (!res.success) throwExpenseApiError(res, 'Failed to delete expense');
  return res.data;
}

export async function fetchAdminExpenseCategories(): Promise<Array<{ id: string; libraryId: string; name: string; color: string }>> {
  const res = await apiFetch<Array<{ id: string; libraryId: string; name: string; color: string }>>(
    ADMIN_ACCOUNTS_EXPENSES_API.CATEGORIES,
    { method: 'GET' },
  );
  if (!res.success) throwExpenseApiError(res, 'Failed to load expense categories');
  return Array.isArray(res.data) ? res.data : [];
}
