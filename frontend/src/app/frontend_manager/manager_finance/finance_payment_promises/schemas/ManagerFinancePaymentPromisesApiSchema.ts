import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { z } from 'zod';

const RawPaymentPromiseSchema = z.object({
  id: z.union([z.number(), z.string()]),
  studentName: z.string().optional().default(''),
  smartId: z.string().optional().default(''),
  phone: z.string().optional(),
  promisedAmount: z.coerce.number().optional(),
  promisedAmountMinor: z.coerce.number().optional(),
  expectedDate: z.string().optional().default(''),
  daysUntilDue: z.coerce.number().optional(),
  timesChanged: z.coerce.number().optional().default(0),
  status: z.string().optional().default('pending'),
  fulfilledDate: z.string().nullable().optional(),
  remarks: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
}).passthrough();

function normalizeStatus(raw: string): 'pending' | 'fulfilled' | 'overdue' {
  const lower = raw.trim().toLowerCase();
  if (lower === 'fulfilled' || lower === 'paid') return 'fulfilled';
  if (lower === 'overdue' || lower === 'missed') return 'overdue';
  return 'pending';
}

function normalizeRow(row: z.infer<typeof RawPaymentPromiseSchema>, fallbackIndex: number): ManagerFinancePaymentPromisesPaymentPromiseSample {
  const numericId = typeof row.id === 'number' ? row.id : Number.parseInt(String(row.id).replace(/\D/g, ''), 10);
  const id = Number.isFinite(numericId) && numericId > 0 ? numericId : fallbackIndex + 1;
  return {
    id,
    backendId: String(row.id),
    studentName: row.studentName,
    smartId: row.smartId,
    phone: row.phone,
    promisedAmount: row.promisedAmount ?? row.promisedAmountMinor ?? 0,
    expectedDate: row.expectedDate,
    daysUntilDue: row.daysUntilDue ?? 0,
    timesChanged: row.timesChanged ?? 0,
    status: normalizeStatus(row.status),
    fulfilledDate: row.fulfilledDate ?? undefined,
    remarks: row.remarks ?? row.notes ?? undefined,
  };
}

export const ManagerFinancePaymentPromiseItemSchema = RawPaymentPromiseSchema.transform((row) =>
  normalizeRow(row, 0),
);

export const ManagerFinancePaymentPromisesListSchema = z
  .union([
    z.array(RawPaymentPromiseSchema),
    z.object({ items: z.array(RawPaymentPromiseSchema) }).passthrough(),
  ])
  .transform((payload): ManagerFinancePaymentPromisesPaymentPromiseSample[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, index) => normalizeRow(row, index));
  });

export const ManagerFinancePaymentPromisesExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerFinancePaymentPromisesExportCsvResult = z.infer<typeof ManagerFinancePaymentPromisesExportCsvSchema>;
