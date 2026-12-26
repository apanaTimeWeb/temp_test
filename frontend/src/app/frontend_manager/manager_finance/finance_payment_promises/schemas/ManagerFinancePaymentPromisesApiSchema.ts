import type {
  ManagerFinancePaymentPromiseCandidate,
  ManagerFinancePaymentPromisesPaymentPromiseSample,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { z } from 'zod';

const RawPaymentPromiseSchema = z.object({
  id: z.union([z.number(), z.string()]),
  branchId: z.string().nullable().optional(),
  memberId: z.string().nullable().optional(),
  studentName: z.string().nullable().optional().default(''),
  smartId: z.string().nullable().optional().default(''),
  phone: z.string().nullable().optional(),
  promisedAmount: z.coerce.number().optional(),
  promisedAmountMinor: z.coerce.number().optional(),
  currency: z.string().nullable().optional(),
  expectedDate: z.string().nullable().optional().default(''),
  daysUntilDue: z.coerce.number().nullable().optional(),
  timesChanged: z.coerce.number().optional().default(0),
  status: z.string().optional().default('pending'),
  fulfilledDate: z.string().nullable().optional(),
  remarks: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
}).strict();

function normalizeStatus(raw: string): 'pending' | 'fulfilled' | 'overdue' | 'broken' {
  const lower = raw.trim().toLowerCase();
  if (lower === 'fulfilled' || lower === 'paid') return 'fulfilled';
  if (lower === 'broken') return 'broken';
  if (lower === 'overdue' || lower === 'missed') return 'overdue';
  return 'pending';
}

function normalizeRow(row: z.infer<typeof RawPaymentPromiseSchema>): ManagerFinancePaymentPromisesPaymentPromiseSample {
  const rawId = String(row.id).trim();
  return {
    id: rawId,
    backendId: rawId,
    memberId: row.memberId ?? undefined,
    studentName: row.studentName ?? '',
    smartId: row.smartId ?? '',
    phone: row.phone ?? undefined,
    promisedAmount: row.promisedAmount ?? row.promisedAmountMinor ?? 0,
    expectedDate: row.expectedDate ?? '',
    daysUntilDue: row.daysUntilDue ?? 0,
    timesChanged: row.timesChanged ?? 0,
    status: normalizeStatus(row.status),
    fulfilledDate: row.fulfilledDate ?? undefined,
    remarks: row.remarks ?? row.notes ?? undefined,
  };
}

export const ManagerFinancePaymentPromiseCandidatesSchema = z
  .array(
    z.object({
      id: z.string(),
      smartId: z.string().nullable().optional(),
      name: z.string().nullable().optional(),
      phone: z.string().nullable().optional(),
      seat: z.string().nullable().optional(),
      status: z.string().nullable().optional(),
      dueFeeMinor: z.coerce.number().optional(),
    }).strict(),
  )
  .transform((rows): ManagerFinancePaymentPromiseCandidate[] =>
    rows.map((row) => ({
      id: row.id,
      smartId: row.smartId ?? undefined,
      name: row.name ?? '',
      phone: row.phone ?? undefined,
      seat: row.seat ?? undefined,
      status: row.status ?? undefined,
      dueFeeMinor: row.dueFeeMinor ?? 0,
    })),
  );

export const ManagerFinancePaymentPromiseItemSchema = RawPaymentPromiseSchema.transform((row) =>
  normalizeRow(row),
);

export const ManagerFinancePaymentPromisesListSchema = z
  .union([
    z.array(RawPaymentPromiseSchema),
    z.object({ items: z.array(RawPaymentPromiseSchema) }).strict(),
  ])
  .transform((payload): ManagerFinancePaymentPromisesPaymentPromiseSample[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row) => normalizeRow(row));
  });

export const ManagerFinancePaymentPromisesExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).strict();

export type ManagerFinancePaymentPromisesExportCsvResult = z.infer<typeof ManagerFinancePaymentPromisesExportCsvSchema>;
