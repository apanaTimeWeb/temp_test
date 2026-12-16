import type {
  ManagerFinanceAutoSuspendConfig,
  ManagerFinanceAutoSuspendSuspendedStudent,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { z } from 'zod';

const RawAutoSuspendRowSchema = z.object({
  id: z.union([z.number(), z.string()]),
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
}).passthrough();

const ConfigPatchSchema = z.object({
  daysBeforeSuspend: z.coerce.number().optional(),
  currentlySuspended: z.coerce.number().optional(),
  autoRestoredThisMonth: z.coerce.number().optional(),
  manualRestores: z.coerce.number().optional(),
}).passthrough();

function normalizeRow(row: z.infer<typeof RawAutoSuspendRowSchema>, fallbackIndex: number): ManagerFinanceAutoSuspendSuspendedStudent {
  const numericId = typeof row.id === 'number' ? row.id : Number.parseInt(String(row.id).replace(/\D/g, ''), 10);
  const id = Number.isFinite(numericId) && numericId > 0 ? numericId : fallbackIndex + 1;
  return {
    id,
    backendId: String(row.id),
    studentId: row.studentId ?? id,
    studentName: row.studentName ?? '',
    smartId: row.smartId ?? '',
    seat: row.seat ?? row.seatCode ?? 'Unassigned',
    shift: row.shift ?? 'Full Day',
    lastPaymentDate: row.lastPaymentDate ?? null,
    daysOverdue: row.daysOverdue ?? row.consecutiveAbsentDays ?? 0,
    suspendedSince: row.suspendedSince ?? row.expiryDate ?? '',
    phone: row.phone ?? undefined,
    status: row.status ?? undefined,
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
    }).passthrough(),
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
      },
    };
  });

export const ManagerFinanceAutoSuspendExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerFinanceAutoSuspendExportCsvResult = z.infer<typeof ManagerFinanceAutoSuspendExportCsvSchema>;
