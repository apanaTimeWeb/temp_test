import type {
  ManagerFinanceAutoSuspendConfig,
  ManagerFinanceAutoSuspendSuspendedStudent,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { z } from 'zod';

const RawAutoSuspendRowSchema = z.object({
  id: z.union([z.number(), z.string()]),
  branchId: z.string().nullable().optional(),
  studentId: z.coerce.number().optional(),
  studentName: z.string().nullable().optional(),
  smartId: z.string().nullable().optional(),
  seat: z.string().nullable().optional(),
  seatCode: z.string().nullable().optional(),
  shift: z.string().nullable().optional(),
  lastPaymentDate: z.string().nullable().optional(),
  daysOverdue: z.coerce.number().nullable().optional(),
  consecutiveAbsentDays: z.coerce.number().nullable().optional(),
  suspendedSince: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  feeStatus: z.string().nullable().optional(),
  dueFeeMinor: z.coerce.number().nullable().optional(),
  hasActivePaymentPromise: z.boolean().nullable().optional(),
  reason: z.string().nullable().optional(),
}).strict();

const ConfigPatchSchema = z.object({
  daysBeforeSuspend: z.coerce.number().optional(),
  currentlySuspended: z.coerce.number().optional(),
  autoRestoredThisMonth: z.coerce.number().optional(),
  manualRestores: z.coerce.number().optional(),
  maxConsecutiveAbsentDays: z.coerce.number().optional(),
  releaseSeatOnSuspend: z.boolean().optional(),
  sendWhatsappWarning: z.boolean().optional(),
  ruleEnabled: z.boolean().optional(),
}).strict();

function normalizeRow(row: z.infer<typeof RawAutoSuspendRowSchema>, fallbackIndex: number): ManagerFinanceAutoSuspendSuspendedStudent {
  const rawId = String(row.id);
  const id = typeof row.id === 'number' && Number.isFinite(row.id) && row.id > 0
    ? row.id
    : /^\d+$/.test(rawId) && Number(rawId) > 0 && Number.isSafeInteger(Number(rawId))
      ? Number(rawId)
      : fallbackIndex + 1;
  return {
    id,
    backendId: rawId,
    studentId: row.studentId ?? id,
    studentName: row.studentName ?? '',
    smartId: row.smartId ?? '',
    seat: row.seat ?? row.seatCode ?? 'Unassigned',
    shift: row.shift ?? 'Full Day',
    lastPaymentDate: row.lastPaymentDate ?? null,
    daysOverdue: row.daysOverdue ?? row.consecutiveAbsentDays ?? 0,
    suspendedSince: row.suspendedSince ?? '',
    phone: row.phone ?? undefined,
    status: row.status ?? undefined,
    feeStatus: row.feeStatus ?? undefined,
    dueFeeMinor: typeof row.dueFeeMinor === 'number' && Number.isFinite(row.dueFeeMinor) ? row.dueFeeMinor : undefined,
    hasActivePaymentPromise: row.hasActivePaymentPromise ?? undefined,
    reason: row.reason ?? undefined,
  };
}

export interface ManagerFinanceAutoSuspendPayload {
  rows: ManagerFinanceAutoSuspendSuspendedStudent[];
  config: ManagerFinanceAutoSuspendConfig;
}

export const ManagerFinanceAutoSuspendItemSchema = RawAutoSuspendRowSchema.transform((row) =>
  normalizeRow(row, 0),
);

export const ManagerFinanceAutoSuspendListSchema = z
  .union([
    z.array(RawAutoSuspendRowSchema),
    z.object({
      items: z.array(RawAutoSuspendRowSchema).optional().default([]),
      config: ConfigPatchSchema.optional(),
    }).strict(),
  ])
  .transform((payload): ManagerFinanceAutoSuspendPayload => {
    const rawRows = Array.isArray(payload) ? payload : payload.items;
    const rows = rawRows.map((row, index) => normalizeRow(row, index));
    const patch = Array.isArray(payload) ? undefined : payload.config;
    return {
      rows,
      config: {
        daysBeforeSuspend: patch?.daysBeforeSuspend ?? 0,
        currentlySuspended: patch?.currentlySuspended ?? rows.length,
        autoRestoredThisMonth: patch?.autoRestoredThisMonth ?? 0,
        manualRestores: patch?.manualRestores ?? 0,
        maxConsecutiveAbsentDays: patch?.maxConsecutiveAbsentDays,
        releaseSeatOnSuspend: patch?.releaseSeatOnSuspend,
        sendWhatsappWarning: patch?.sendWhatsappWarning,
        ruleEnabled: patch?.ruleEnabled,
      },
    };
  });

export const ManagerFinanceAutoSuspendExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).strict();

export const ManagerFinanceAutoSuspendKioskCheckSchema = z.object({
  memberId: z.string(),
  allowed: z.boolean(),
  reason: z.string(),
  status: z.string(),
  daysOverdue: z.coerce.number(),
  hasActivePaymentPromise: z.boolean(),
  suspendedSince: z.string().nullable().optional().default(null),
  isBlacklisted: z.boolean().optional().default(false),
}).strict();

export type ManagerFinanceAutoSuspendExportCsvResult = z.infer<typeof ManagerFinanceAutoSuspendExportCsvSchema>;
export type ManagerFinanceAutoSuspendKioskCheckResult = z.infer<typeof ManagerFinanceAutoSuspendKioskCheckSchema>;
