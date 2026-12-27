import {
  SETTLEMENT_MAX_BANK_REF_LENGTH,
  SETTLEMENT_MAX_NAME_LENGTH,
  SETTLEMENT_MAX_NOTES_LENGTH,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import type {
  Entry,
  ManagerDailySettlementStatusBucket,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { z } from 'zod';

const RawSettlementEntrySchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    branchId: z.string().optional(),
    settlementDate: z.string().optional(),
    shift: z.string().optional(),
    shiftName: z.string().optional(),
    managerId: z.string().nullable().optional(),
    openingBalance: z.coerce.number().optional(),
    openingCashMinor: z.coerce.number().optional(),
    cashCollected: z.coerce.number().optional(),
    cashCollectedMinor: z.coerce.number().optional(),
    upiCollected: z.coerce.number().optional(),
    upiCollectedMinor: z.coerce.number().optional(),
    cardCollected: z.coerce.number().optional(),
    cardCollectedMinor: z.coerce.number().optional(),
    bankCollected: z.coerce.number().optional(),
    bankCollectedMinor: z.coerce.number().optional(),
    expenses: z.coerce.number().optional(),
    expensesPaidMinor: z.coerce.number().optional(),
    closingBalance: z.coerce.number().optional(),
    expectedClosingCashMinor: z.coerce.number().optional(),
    actualHandoverCashMinor: z.coerce.number().optional(),
    retainedFloatMinor: z.coerce.number().optional(),
    differenceMinor: z.coerce.number().optional(),
    currency: z.string().optional(),
    bankDepositSlipUrl: z.string().nullable().optional(),
    bankReferenceNumber: z.string().nullable().optional(),
    managerNotes: z.string().nullable().optional(),
    settledBy: z.string().nullable().optional(),
    managerName: z.string().nullable().optional(),
    status: z.string().optional().default('PENDING'),
    rawStatus: z.string().optional(),
  })
  .strict();

function normalizeStatus(raw: string): ManagerDailySettlementStatusBucket {
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'variance' || normalized === 'discrepancy_flagged') {
    return 'variance';
  }
  if (normalized === 'settled' || normalized === 'submitted' || normalized === 'approved') {
    return 'settled';
  }
  return 'pending';
}

function normalizeEntry(row: z.infer<typeof RawSettlementEntrySchema>): Entry {
  return {
    id: row.id,
    branchId: row.branchId,
    settlementDate: row.settlementDate,
    shift: row.shiftName ?? row.shift ?? '',
    openingBalance: row.openingCashMinor ?? row.openingBalance ?? 0,
    cashCollected: row.cashCollectedMinor ?? row.cashCollected ?? 0,
    upiCollected: row.upiCollectedMinor ?? row.upiCollected ?? 0,
    cardCollected: row.cardCollectedMinor ?? row.cardCollected ?? 0,
    bankCollected: row.bankCollectedMinor ?? row.bankCollected ?? 0,
    expenses: row.expensesPaidMinor ?? row.expenses ?? 0,
    closingBalance: row.expectedClosingCashMinor ?? row.closingBalance ?? 0,
    actualHandoverCashMinor: row.actualHandoverCashMinor,
    retainedFloatMinor: row.retainedFloatMinor ?? 0,
    differenceMinor: row.differenceMinor,
    ...(row.currency ? { currency: row.currency } : {}),
    bankDepositSlipUrl: row.bankDepositSlipUrl ?? null,
    bankReferenceNumber: row.bankReferenceNumber ?? null,
    managerNotes: row.managerNotes ?? null,
    settledBy: row.managerName ?? row.settledBy ?? '',
    status: normalizeStatus(row.status),
    rawStatus: row.status,
  };
}

export const ManagerDailySettlementItemSchema = RawSettlementEntrySchema.transform((row) =>
  normalizeEntry(row),
);

export const ManagerDailySettlementsListSchema = z
  .union([
    z.array(RawSettlementEntrySchema),
    z.object({ items: z.array(RawSettlementEntrySchema) }).strict(),
  ])
  .transform((payload): Entry[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row) => normalizeEntry(row));
  });

export const ManagerDailySettlementKpisSchema = z
  .object({
    totalCashCollected: z.coerce.number().optional(),
    totalCashCollectedMinor: z.coerce.number().optional(),
    totalUpiCollected: z.coerce.number().optional(),
    totalUpiCollectedMinor: z.coerce.number().optional(),
    totalCardCollectedMinor: z.coerce.number().optional(),
    totalBankCollectedMinor: z.coerce.number().optional(),
    totalExpenses: z.coerce.number().optional(),
    totalExpensesMinor: z.coerce.number().optional(),
    netClosingBalance: z.coerce.number().optional(),
    netExpectedCashMinor: z.coerce.number().optional(),
    pendingCount: z.coerce.number().optional(),
    pendingApprovalCount: z.coerce.number().optional(),
    discrepancyCount: z.coerce.number().optional(),
    settledCount: z.coerce.number().optional(),
    currency: z.string().optional(),
  })
  .strict()
  .transform((raw) => ({
    totalCashCollected: raw.totalCashCollectedMinor ?? raw.totalCashCollected ?? 0,
    totalUpiCollected: raw.totalUpiCollectedMinor ?? raw.totalUpiCollected ?? 0,
    totalCardCollected: raw.totalCardCollectedMinor ?? 0,
    totalBankCollected: raw.totalBankCollectedMinor ?? 0,
    totalExpenses: raw.totalExpensesMinor ?? raw.totalExpenses ?? 0,
    netClosingBalance: raw.netExpectedCashMinor ?? raw.netClosingBalance ?? 0,
    pendingCount: raw.pendingCount ?? 0,
    pendingApprovalCount: raw.pendingApprovalCount,
    discrepancyCount: raw.discrepancyCount,
    settledCount: raw.settledCount ?? 0,
    ...(raw.currency ? { currency: raw.currency } : {}),
  }));

export const ManagerDailySettlementShiftOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  startTime: z.string().optional().default(''),
  endTime: z.string().optional().default(''),
});

export const ManagerDailySettlementShiftsListSchema = z.array(ManagerDailySettlementShiftOptionSchema);

export const ManagerDailySettlementExportCsvSchema = z
  .object({
    filename: z.string(),
    csv: z.string(),
    count: z.coerce.number(),
    totalMatching: z.coerce.number().optional(),
    truncated: z.boolean().optional(),
  })
  .strict();

const nonNegativeIntSchema = z.coerce
  .number()
  .int('validation_integer_required')
  .min(0, 'validation_non_negative');

export const ManagerDailySettlementHandoverFormSchema = z.object({
  counts: z.object({
    n500: nonNegativeIntSchema,
    n200: nonNegativeIntSchema,
    n100: nonNegativeIntSchema,
    n50: nonNegativeIntSchema,
    n20: nonNegativeIntSchema,
    n10: nonNegativeIntSchema,
    coins: nonNegativeIntSchema,
  }),
  retainedFloat: nonNegativeIntSchema,
  ownerName: z
    .string()
    .trim()
    .min(1, 'validation_owner_required')
    .max(SETTLEMENT_MAX_NAME_LENGTH, 'validation_max_length'),
  managerName: z
    .string()
    .trim()
    .min(1, 'validation_manager_required')
    .max(SETTLEMENT_MAX_NAME_LENGTH, 'validation_max_length'),
  bankReferenceNumber: z
    .string()
    .trim()
    .max(SETTLEMENT_MAX_BANK_REF_LENGTH, 'validation_max_length')
    .optional(),
  managerNotes: z
    .string()
    .trim()
    .max(SETTLEMENT_MAX_NOTES_LENGTH, 'validation_max_length')
    .optional(),
});

export type ManagerDailySettlementKpis = z.infer<typeof ManagerDailySettlementKpisSchema>;
export type ManagerDailySettlementShiftOption = z.infer<typeof ManagerDailySettlementShiftOptionSchema>;
export type ManagerDailySettlementExportCsvResult = z.infer<typeof ManagerDailySettlementExportCsvSchema>;
export type ManagerDailySettlementHandoverFormValues = z.infer<typeof ManagerDailySettlementHandoverFormSchema>;
