// RESPONSIBILITY: Zod boundary validation schemas for manager accounts_expenses API responses.
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { z } from 'zod';

const RawExpenseSchema = z.object({
  id: z.union([z.number(), z.string()]),
  backendId: z.string().optional(),
  branchId: z.string().nullable().optional(),
  expenseDate: z.string().optional(),
  date: z.string().optional(),
  categoryId: z.string().nullable().optional(),
  categoryName: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional().default(''),
  amountMinor: z.coerce.number().optional(),
  amount: z.coerce.number().optional(),
  currency: z.string().optional(),
  paidBy: z.string().nullable().optional(),
  mode: z.string().optional().default('CASH'),
  isPettyCashRequest: z.boolean().optional(),
  requestedBy: z.string().nullable().optional(),
  source: z.string().optional(),
  voucherNo: z.string().nullable().optional(),
  vendorName: z.string().nullable().optional(),
  receiptUrl: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
}).strict();

function normalizeMode(raw: string): Expense['mode'] {
  const lower = raw.trim().toLowerCase();
  if (lower === 'upi' || lower === 'card' || lower === 'bank') return lower;
  return 'cash';
}

function normalizeExpense(r: z.infer<typeof RawExpenseSchema>, idx: number): Expense {
  const rawId = r.backendId?.trim() || String(r.id);
  const isPureNumeric = /^\d+$/.test(String(r.id));
  const numId = typeof r.id === 'number' ? r.id : isPureNumeric ? Number.parseInt(String(r.id), 10) : idx + 1;
  const mode = normalizeMode(r.mode);
  const source: Expense['source'] =
    r.source === 'bank_direct' || r.source === 'petty_cash'
      ? r.source
      : r.isPettyCashRequest === true || mode === 'cash'
        ? 'petty_cash'
        : 'bank_direct';
  return {
    id: Number.isFinite(numId) && numId > 0 ? numId : idx + 1,
    backendId: rawId,
    ...(r.branchId !== undefined ? { branchId: r.branchId } : {}),
    ...(r.requestedBy !== undefined ? { requestedBy: r.requestedBy } : {}),
    date: String(r.expenseDate ?? r.date ?? '').slice(0, 10),
    category: r.categoryName ?? r.category ?? '',
    description: r.description,
    amount: r.amountMinor ?? r.amount ?? 0,
    ...(r.currency ? { currency: r.currency } : {}),
    paidBy: r.paidBy?.trim() ?? '',
    mode,
    source,
    ...(r.voucherNo ? { voucherNo: r.voucherNo } : {}),
    ...(r.vendorName ? { vendorName: r.vendorName } : {}),
    ...(r.receiptUrl ? { receiptUrl: r.receiptUrl } : {}),
    ...(r.notes ? { notes: r.notes } : {}),
    ...(r.status ? { status: r.status } : {}),
  };
}

export const ManagerExpenseItemSchema = RawExpenseSchema.transform((r) => normalizeExpense(r, 0));

export const ManagerExpensesListSchema = z
  .union([
    z.array(RawExpenseSchema),
    z.object({ items: z.array(RawExpenseSchema) }).strict(),
  ])
  .transform((payload): Expense[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((r, idx) => normalizeExpense(r, idx));
  });

export const ManagerExpensesBranchInfoSchema = z.object({
  branchId: z.string().nullable().optional(),
}).strict();

export const ManagerExpensesExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
  totalMatching: z.coerce.number().optional(),
  truncated: z.boolean().optional(),
}).strict();

export const ManagerExpenseCategoriesSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    budgetMinor: z.coerce.number().optional(),
    currency: z.string().optional(),
  }),
);

export const ManagerExpenseDeleteResultSchema = z.object({
  id: z.string().optional(),
  deleted: z.boolean().optional(),
}).strict();

export type ManagerExpensesBranchInfo = z.infer<typeof ManagerExpensesBranchInfoSchema>;
export type ManagerExpensesExportCsvResult = z.infer<typeof ManagerExpensesExportCsvSchema>;
export type ManagerExpenseDeleteResult = z.infer<typeof ManagerExpenseDeleteResultSchema>;
export type ManagerExpenseCategoriesResult = z.infer<typeof ManagerExpenseCategoriesSchema>;
