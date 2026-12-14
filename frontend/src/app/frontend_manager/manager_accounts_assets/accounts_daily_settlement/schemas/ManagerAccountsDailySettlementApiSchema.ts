import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { z } from 'zod';

const RawSettlementEntrySchema = z.object({
  id: z.union([z.number(), z.string()]),
  branchId: z.string().optional(),
  settlementDate: z.string().optional(),
  shift: z.string().optional(),
  shiftName: z.string().optional(),
  openingBalance: z.coerce.number().optional(),
  openingCashMinor: z.coerce.number().optional(),
  cashCollected: z.coerce.number().optional(),
  cashCollectedMinor: z.coerce.number().optional(),
  upiCollected: z.coerce.number().optional(),
  upiCollectedMinor: z.coerce.number().optional(),
  expenses: z.coerce.number().optional(),
  expensesPaidMinor: z.coerce.number().optional(),
  closingBalance: z.coerce.number().optional(),
  expectedClosingCashMinor: z.coerce.number().optional(),
  settledBy: z.string().nullable().optional(),
  managerName: z.string().nullable().optional(),
  status: z.string().optional().default('pending'),
}).passthrough();

function normalizeStatus(raw: string): 'pending' | 'settled' {
  const s = raw.trim().toLowerCase();
  return s === 'settled' || s === 'submitted' || s === 'approved' ? 'settled' : 'pending';
}

function normalizeEntry(row: z.infer<typeof RawSettlementEntrySchema>, index: number): Entry {
  const numId = typeof row.id === 'number' ? row.id : Number.parseInt(String(row.id).replace(/\D/g, ''), 10);
  return {
    id: Number.isFinite(numId) && numId > 0 ? numId : index + 1,
    branchId: row.branchId,
    settlementDate: row.settlementDate,
    shift: row.shiftName ?? row.shift ?? '',
    openingBalance: row.openingCashMinor ?? row.openingBalance ?? 0,
    cashCollected: row.cashCollectedMinor ?? row.cashCollected ?? 0,
    upiCollected: row.upiCollectedMinor ?? row.upiCollected ?? 0,
    expenses: row.expensesPaidMinor ?? row.expenses ?? 0,
    closingBalance: row.expectedClosingCashMinor ?? row.closingBalance ?? 0,
    settledBy: row.managerName ?? row.settledBy ?? '',
    status: normalizeStatus(row.status),
  };
}

export const ManagerDailySettlementItemSchema = RawSettlementEntrySchema.transform((row) =>
  normalizeEntry(row, 0),
);

export const ManagerDailySettlementsListSchema = z
  .union([
    z.array(RawSettlementEntrySchema),
    z.object({ items: z.array(RawSettlementEntrySchema) }).passthrough(),
  ])
  .transform((payload): Entry[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, index) => normalizeEntry(row, index));
  });

export const ManagerDailySettlementKpisSchema = z.object({
  totalCashCollected: z.coerce.number().optional(),
  totalCashCollectedMinor: z.coerce.number().optional(),
  totalUpiCollected: z.coerce.number().optional(),
  totalUpiCollectedMinor: z.coerce.number().optional(),
  totalExpenses: z.coerce.number().optional(),
  totalExpensesMinor: z.coerce.number().optional(),
  netClosingBalance: z.coerce.number().optional(),
  netExpectedCashMinor: z.coerce.number().optional(),
}).passthrough().transform((raw) => ({
  totalCashCollected: raw.totalCashCollectedMinor ?? raw.totalCashCollected ?? 0,
  totalUpiCollected: raw.totalUpiCollectedMinor ?? raw.totalUpiCollected ?? 0,
  totalExpenses: raw.totalExpensesMinor ?? raw.totalExpenses ?? 0,
  netClosingBalance: raw.netExpectedCashMinor ?? raw.netClosingBalance ?? 0,
}));

export const ManagerDailySettlementExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerDailySettlementKpis = z.infer<typeof ManagerDailySettlementKpisSchema>;
export type ManagerDailySettlementExportCsvResult = z.infer<typeof ManagerDailySettlementExportCsvSchema>;
