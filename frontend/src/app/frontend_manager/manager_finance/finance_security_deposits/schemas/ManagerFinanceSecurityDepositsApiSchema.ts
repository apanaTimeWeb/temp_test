import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { z } from 'zod';

const RawSecurityDepositSchema = z.object({
  id: z.union([z.number(), z.string()]),
  branchId: z.string().nullable().optional(),
  memberId: z.string().nullable().optional(),
  studentName: z.string().nullable().optional().default(''),
  smartId: z.string().nullable().optional().default(''),
  depositAmount: z.coerce.number().optional(),
  depositAmountMinor: z.coerce.number().optional(),
  refundableMinor: z.coerce.number().optional(),
  currency: z.string().nullable().optional(),
  collectedBy: z.string().nullable().optional().default('Manager'),
  collectedDate: z.string().nullable().optional(),
  deductionAmount: z.coerce.number().optional(),
  deductionAmountMinor: z.coerce.number().optional(),
  deductionReason: z.string().nullable().optional(),
  seatCode: z.string().nullable().optional(),
  lostKeyFeeMinor: z.coerce.number().nullable().optional(),
  status: z.string().optional().default('held'),
  refundedDate: z.string().nullable().optional(),
}).strict();

function normalizeStatus(raw: string): 'held' | 'refunded' | 'forfeited' {
  const lower = raw.trim().toLowerCase();
  if (lower === 'refunded') return 'refunded';
  if (lower === 'forfeited') return 'forfeited';
  return 'held';
}

function normalizeRow(row: z.infer<typeof RawSecurityDepositSchema>, fallbackIndex: number): ManagerFinanceSecurityDepositsSampleDeposit {
  const rawId = String(row.id);
  const id = typeof row.id === 'number' && Number.isFinite(row.id) && row.id > 0
    ? row.id
    : /^\d+$/.test(rawId) && Number(rawId) > 0 && Number.isSafeInteger(Number(rawId))
      ? Number(rawId)
      : fallbackIndex + 1;
  return {
    id,
    backendId: rawId,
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
    seatCode: row.seatCode ?? undefined,
    lostKeyFeeMajor: typeof row.lostKeyFeeMinor === 'number' && Number.isFinite(row.lostKeyFeeMinor) && row.lostKeyFeeMinor > 0
      ? Math.round(row.lostKeyFeeMinor) / 100
      : undefined,
  };
}

export const ManagerFinanceSecurityDepositItemSchema = RawSecurityDepositSchema.transform((row) =>
  normalizeRow(row, 0),
);

export const ManagerFinanceSecurityDepositsListSchema = z
  .union([
    z.array(RawSecurityDepositSchema),
    z.object({ items: z.array(RawSecurityDepositSchema) }).strict(),
  ])
  .transform((payload): ManagerFinanceSecurityDepositsSampleDeposit[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, index) => normalizeRow(row, index));
  });

export const ManagerFinanceSecurityDepositsExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).strict();

export type ManagerFinanceSecurityDepositsExportCsvResult = z.infer<typeof ManagerFinanceSecurityDepositsExportCsvSchema>;

export const ManagerFinanceSecurityDepositMemberOptionSchema = z.object({
  id: z.string(),
  smartId: z.string().nullable().optional().default(''),
  name: z.string(),
  seatCode: z.string().nullable().optional(),
  currency: z.string().nullable().optional().default('INR'),
}).strict();

export const ManagerFinanceSecurityDepositMemberOptionsSchema = z.array(ManagerFinanceSecurityDepositMemberOptionSchema);
export type ManagerFinanceSecurityDepositMemberOption = z.infer<typeof ManagerFinanceSecurityDepositMemberOptionSchema>;
