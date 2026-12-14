import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { z } from 'zod';

const RawSettlementEntrySchema = z.object({
  id: z.union([z.number(), z.string()]),
  branchId: z.string().optional(),
  shift: z.string().optional().default(''),
  openingBalance: z.coerce.number().optional().default(0),
  cashCollected: z.coerce.number().optional().default(0),
  upiCollected: z.coerce.number().optional().default(0),
  expenses: z.coerce.number().optional().default(0),
  closingBalance: z.coerce.number().optional().default(0),
  settledBy: z.string().nullable().optional().default(''),
  status: z.string().optional().default('pending'),
}).passthrough();

function normalizeStatus(raw: string): 'pending' | 'settled' {
  return raw.trim().toLowerCase() === 'settled' ? 'settled' : 'pending';
}

function normalizeEntry(row: z.infer<typeof RawSettlementEntrySchema>, index: number): Entry {
  const numId = typeof row.id === 'number' ? row.id : Number.parseInt(String(row.id).replace(/\D/g, ''), 10);
  return {
    id: Number.isFinite(numId) && numId > 0 ? numId : index + 1,
    shift: row.shift,
    openingBalance: row.openingBalance,
    cashCollected: row.cashCollected,
    upiCollected: row.upiCollected,
    expenses: row.expenses,
    closingBalance: row.closingBalance,
    settledBy: row.settledBy ?? '',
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
  totalCashCollected: z.coerce.number().optional().default(0),
  totalUpiCollected: z.coerce.number().optional().default(0),
  totalExpenses: z.coerce.number().optional().default(0),
  netClosingBalance: z.coerce.number().optional().default(0),
}).passthrough();

export const ManagerDailySettlementExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerDailySettlementKpis = z.infer<typeof ManagerDailySettlementKpisSchema>;
export type ManagerDailySettlementExportCsvResult = z.infer<typeof ManagerDailySettlementExportCsvSchema>;
