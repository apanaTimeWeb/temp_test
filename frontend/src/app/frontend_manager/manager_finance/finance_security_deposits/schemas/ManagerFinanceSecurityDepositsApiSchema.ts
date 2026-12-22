import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { z } from 'zod';

const RawSecurityDepositSchema = z.object({
  id: z.union([z.number(), z.string()]),
  studentName: z.string().nullable().optional().default(''),
  smartId: z.string().nullable().optional().default(''),
  depositAmount: z.coerce.number().optional(),
  depositAmountMinor: z.coerce.number().optional(),
  collectedBy: z.string().nullable().optional().default('Manager'),
  collectedDate: z.string().nullable().optional(),
  deductionAmount: z.coerce.number().optional(),
  deductionAmountMinor: z.coerce.number().optional(),
  deductionReason: z.string().nullable().optional(),
  status: z.string().optional().default('held'),
  refundedDate: z.string().nullable().optional(),
}).passthrough();

function normalizeStatus(raw: string): 'held' | 'refunded' | 'forfeited' {
  const lower = raw.trim().toLowerCase();
  if (lower === 'refunded') return 'refunded';
  if (lower === 'forfeited') return 'forfeited';
  return 'held';
}

function normalizeRow(row: z.infer<typeof RawSecurityDepositSchema>, fallbackIndex: number): ManagerFinanceSecurityDepositsSampleDeposit {
  const numericId = typeof row.id === 'number' ? row.id : Number.parseInt(String(row.id).replace(/\D/g, ''), 10);
  const id = Number.isFinite(numericId) && numericId > 0 ? numericId : fallbackIndex + 1;
  return {
    id,
    backendId: String(row.id),
    studentName: row.studentName ?? '',
    smartId: row.smartId ?? '',
    depositAmount:
      row.depositAmount !== undefined ? row.depositAmount : Math.round(row.depositAmountMinor ?? 0) / 100,
    collectedBy: row.collectedBy ?? 'Manager',
    collectedDate: row.collectedDate ?? '',
    deductionAmount:
      row.deductionAmount !== undefined ? row.deductionAmount : Math.round(row.deductionAmountMinor ?? 0) / 100,
    deductionReason: row.deductionReason ?? undefined,
    status: normalizeStatus(row.status),
    refundedDate: row.refundedDate ?? undefined,
  };
}

export const ManagerFinanceSecurityDepositItemSchema = RawSecurityDepositSchema.transform((row) =>
  normalizeRow(row, 0),
);

export const ManagerFinanceSecurityDepositsListSchema = z
  .union([
    z.array(RawSecurityDepositSchema),
    z.object({ items: z.array(RawSecurityDepositSchema) }).passthrough(),
  ])
  .transform((payload): ManagerFinanceSecurityDepositsSampleDeposit[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, index) => normalizeRow(row, index));
  });

export const ManagerFinanceSecurityDepositsExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerFinanceSecurityDepositsExportCsvResult = z.infer<typeof ManagerFinanceSecurityDepositsExportCsvSchema>;
