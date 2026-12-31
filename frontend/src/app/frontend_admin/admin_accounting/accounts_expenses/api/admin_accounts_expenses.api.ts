import { ADMIN_ACCOUNTS_EXPENSES_API } from '@/app/frontend_admin/admin_accounting/accounts_expenses/config/admin_accounts_expenses.url_config';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { AdminAccountingExpenseRecordSchema } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { parseSafeExpenseMinor, resolveSafeExpenseCurrency } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/AdminAccountsExpensesFormatCurrency';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { ApiResponseError, type ApiFailure } from '@/lib/apiSchema';
import { z } from 'zod';

function throwExpenseApiError(res: ApiFailure, fallback: string): never {
  throw new ApiResponseError(res.message || fallback, { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId, validationErrors: res.validationErrors });
}

const RawBackendExpenseRowSchema = z.record(z.unknown());
const RawBackendExpenseListPayloadSchema = z.union([
  z.array(RawBackendExpenseRowSchema),
  z.object({ items: z.array(RawBackendExpenseRowSchema) }).passthrough(),
]);

function normalizeCategory(raw: unknown): string {
  const val = typeof raw === 'string' ? raw.trim() : '';
  return val || 'Miscellaneous';
}

function normalizeMode(raw: unknown): AdminAccountingExpense['mode'] {
  const val = String(raw ?? 'cash').toLowerCase();
  if (val === 'upi' || val === 'card' || val === 'bank') return val;
  if (val === 'bank_transfer') return 'bank';
  return 'cash';
}

function normalizeDate(raw: unknown): string {
  const iso = String(raw ?? '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : '';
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
  const amountMinor = parseSafeExpenseMinor(row.amountMinor ?? row.amount);
  if (amountMinor === null) return null;
  const currency = resolveSafeExpenseCurrency(typeof row.currency === 'string' ? row.currency : undefined);

  const candidate: AdminAccountingExpense = {
    id: numericId,
    backendId,
    branchId: typeof row.branchId === 'string' ? row.branchId : undefined,
    date: normalizeDate(row.expenseDate ?? row.date),
    category: normalizeCategory(row.categoryName ?? row.category),
    categoryId: typeof row.categoryId === 'string' && row.categoryId.trim() ? row.categoryId.trim() : null,
    categoryColor: typeof row.categoryColor === 'string' && row.categoryColor.trim() ? row.categoryColor.trim() : null,
    description: String(row.description ?? '').trim() || 'Operational Expense',
    amount: amountMinor,
    currency,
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
}): Promise<{ expenses: AdminAccountingExpense[]; backendIdsByRowId: Record<number, string>; droppedRowCount: number }> {
  const sp = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all') sp.set('branchId', params.branchId);
  if (params?.status && params.status !== 'all') sp.set('status', params.status);
  if (params?.category && params.category !== 'all') sp.set('categoryName', params.category);
  if (params?.search?.trim()) sp.set('search', params.search.trim());
  if (params?.startDate) sp.set('startDate', params.startDate);
  if (params?.endDate) sp.set('endDate', params.endDate);
  const limit = params?.limit ?? 100;
  const fetchOne = async (page: number) => {
    const pSp = new URLSearchParams(sp);
    pSp.set('page', String(page));
    pSp.set('limit', String(limit));
    const res = await apiFetch<unknown>(`${ADMIN_ACCOUNTS_EXPENSES_API.LIST}?${pSp.toString()}`, { method: 'GET' });
    if (!res.success) throwExpenseApiError(res, 'Failed to load expenses');
    const parsedPayload = RawBackendExpenseListPayloadSchema.safeParse(res.data);
    if (!parsedPayload.success) throw new Error('Invalid expense ledger response format from server.');
    return { rows: Array.isArray(parsedPayload.data) ? parsedPayload.data : parsedPayload.data.items, meta: res.meta };
  };
  const first = await fetchOne(params?.page && params.page > 0 ? params.page : 1);
  const rawRows = [...first.rows];
  if (!params?.page) {
    const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? rawRows.length) / limit)) || 1));
    for (let p = 2; p <= totalPages; p++) rawRows.push(...(await fetchOne(p)).rows);
  }
  const seen = new Set<string>();
  const expenses: AdminAccountingExpense[] = [];
  const backendIdsByRowId: Record<number, string> = {};
  let droppedRowCount = 0;
  rawRows.forEach((row, idx) => {
    const rawKey = row.id != null ? String(row.id) : '';
    if (rawKey && seen.has(rawKey)) return;
    if (rawKey) seen.add(rawKey);
    const normalized = normalizeBackendExpenseRow(row, idx);
    if (normalized) {
      expenses.push(normalized.expense);
      backendIdsByRowId[normalized.expense.id] = normalized.backendId;
    } else {
      droppedRowCount += 1;
    }
  });
  return { expenses, backendIdsByRowId, droppedRowCount };
}

export interface CreateAdminExpenseInput {
  branchId: string;
  expenseDate: string;
  categoryId?: string;
  categoryName: string;
  description: string;
  amountMinor: number;
  paidBy?: string;
  mode: 'CASH' | 'UPI' | 'CARD' | 'BANK';
  vendorName?: string;
  notes?: string;
  isPettyCashRequest?: boolean;
}

export async function createAdminExpense(body: CreateAdminExpenseInput, idempotencyKey?: string) {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_ACCOUNTS_EXPENSES_API.CREATE, {
    method: 'POST', idempotencyKey: idempotencyKey ?? createIdempotencyKey(), body: JSON.stringify(body),
  });
  if (!res.success) throwExpenseApiError(res, 'Failed to save expense');
  return res.data;
}

export async function updateAdminExpenseApproval(
  id: string, body: { status: 'APPROVED' | 'REJECTED'; rejectionReason?: string }, idempotencyKey?: string,
) {
  const res = await apiFetch<unknown>(ADMIN_ACCOUNTS_EXPENSES_API.APPROVAL(id), {
    method: 'PATCH', idempotencyKey: idempotencyKey ?? createIdempotencyKey(), body: JSON.stringify(body),
  });
  if (!res.success) throwExpenseApiError(res, 'Failed to update expense approval');
  return res.data;
}

export async function deleteAdminExpense(id: string, idempotencyKey?: string) {
  const res = await apiFetch<{ id: string }>(ADMIN_ACCOUNTS_EXPENSES_API.DELETE(id), {
    method: 'DELETE', idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  if (!res.success) throwExpenseApiError(res, 'Failed to delete expense');
  return res.data;
}

type AdminExpenseCategoryDto = { id: string; libraryId: string; name: string; color: string };
export async function fetchAdminExpenseCategories(): Promise<AdminExpenseCategoryDto[]> {
  const res = await apiFetch<AdminExpenseCategoryDto[]>(ADMIN_ACCOUNTS_EXPENSES_API.CATEGORIES, { method: 'GET' });
  if (!res.success) throwExpenseApiError(res, 'Failed to load expense categories');
  return Array.isArray(res.data) ? res.data.filter((c) => Boolean(c?.name?.trim())).map((c) => ({ id: String(c.id ?? '').trim(), libraryId: String(c.libraryId ?? '').trim(), name: c.name.trim(), color: typeof c.color === 'string' ? c.color.trim() : '' })) : [];
}
export async function createAdminExpenseCategory(body: { name: string; color?: string; budgetMinor?: number; currency?: string }, idempotencyKey?: string): Promise<AdminExpenseCategoryDto> {
  const res = await apiFetch<AdminExpenseCategoryDto>(ADMIN_ACCOUNTS_EXPENSES_API.CATEGORIES, { method: 'POST', idempotencyKey: idempotencyKey ?? createIdempotencyKey(), body: JSON.stringify(body) });
  if (!res.success || !res.data) throwExpenseApiError(res as ApiFailure, 'Failed to create expense category');
  return res.data;
}
export async function updateAdminExpenseCategory(id: string, body: { name?: string; color?: string; budgetMinor?: number }, idempotencyKey?: string): Promise<AdminExpenseCategoryDto> {
  const res = await apiFetch<AdminExpenseCategoryDto>(ADMIN_ACCOUNTS_EXPENSES_API.CATEGORY_ITEM(id), { method: 'PATCH', idempotencyKey: idempotencyKey ?? createIdempotencyKey(), body: JSON.stringify(body) });
  if (!res.success || !res.data) throwExpenseApiError(res as ApiFailure, 'Failed to update expense category');
  return res.data;
}
export async function deleteAdminExpenseCategory(id: string): Promise<{ id: string }> {
  const res = await apiFetch<{ id: string }>(ADMIN_ACCOUNTS_EXPENSES_API.CATEGORY_ITEM(id), { method: 'DELETE' });
  if (!res.success || !res.data) throwExpenseApiError(res as ApiFailure, 'Failed to delete expense category');
  return res.data;
}
export async function seedDefaultAdminExpenseCategories(currency?: string, idempotencyKey?: string): Promise<{ createdCount: number; categories: AdminExpenseCategoryDto[] }> {
  const res = await apiFetch<{ createdCount: number; categories: AdminExpenseCategoryDto[] }>(ADMIN_ACCOUNTS_EXPENSES_API.CATEGORIES_SEED_DEFAULTS, { method: 'POST', idempotencyKey: idempotencyKey ?? createIdempotencyKey(), body: JSON.stringify(currency ? { currency } : {}) });
  if (!res.success || !res.data) throwExpenseApiError(res as ApiFailure, 'Failed to add starter categories');
  return res.data;
}
