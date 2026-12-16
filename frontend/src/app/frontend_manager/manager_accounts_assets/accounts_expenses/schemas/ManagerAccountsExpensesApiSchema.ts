import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { z } from 'zod';

const RawExpenseSchema = z.object({
  id: z.union([z.number(), z.string()]),
  expenseDate: z.string().optional(),
  date: z.string().optional(),
  categoryName: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional().default(''),
  amountMinor: z.coerce.number().optional(),
  amount: z.coerce.number().optional(),
  paidBy: z.string().nullable().optional().transform((v) => v ?? 'Manager'),
  mode: z.string().optional().default('CASH'),
  isPettyCashRequest: z.boolean().optional(),
  source: z.string().optional(),
}).passthrough();

function normalizeMode(raw: string): Expense['mode'] {
  const lower = raw.trim().toLowerCase();
  if (lower === 'upi' || lower === 'card' || lower === 'bank') return lower;
  return 'cash';
}

function normalizeExpense(r: z.infer<typeof RawExpenseSchema>, idx: number): Expense {
  const numId = typeof r.id === 'number' ? r.id : Number.parseInt(String(r.id).replace(/\D/g, ''), 10);
  const mode = normalizeMode(r.mode);
  const source: Expense['source'] =
    r.source === 'bank_direct' || r.source === 'petty_cash'
      ? r.source
      : typeof r.isPettyCashRequest === 'boolean'
        ? r.isPettyCashRequest
          ? 'petty_cash'
          : 'bank_direct'
        : mode === 'cash'
          ? 'petty_cash'
          : 'bank_direct';
  return {
    id: Number.isFinite(numId) && numId > 0 ? numId : idx + 1,
    backendId: String(r.id),
    date: String(r.expenseDate ?? r.date ?? '').slice(0, 10),
    category: r.categoryName ?? r.category ?? 'Other',
    description: r.description,
    amount: r.amountMinor ?? r.amount ?? 0,
    paidBy: r.paidBy,
    mode,
    source,
  };
}

export const ManagerExpenseItemSchema = RawExpenseSchema.transform((r) => normalizeExpense(r, 0));

export const ManagerExpensesListSchema = z
  .union([
    z.array(RawExpenseSchema),
    z.object({ items: z.array(RawExpenseSchema) }).passthrough(),
  ])
  .transform((payload): Expense[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((r, idx) => normalizeExpense(r, idx));
  });

export const ManagerExpensesBranchInfoSchema = z.object({
  branchId: z.string().nullable().optional(),
}).passthrough();

export const ManagerExpensesExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerExpensesBranchInfo = z.infer<typeof ManagerExpensesBranchInfoSchema>;
export type ManagerExpensesExportCsvResult = z.infer<typeof ManagerExpensesExportCsvSchema>;
