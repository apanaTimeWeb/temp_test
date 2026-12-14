import { z } from 'zod';
import type { RenewalListRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsTypes';

const RawRenewalRowSchema = z.object({
  id: z.union([z.string(), z.number()]),
  studentName: z.string().optional(),
  name: z.string().optional(),
  smartId: z.string().optional().default(''),
  shift: z.string().optional(),
  shiftName: z.string().optional(),
  plan: z.string().optional(),
  planName: z.string().optional(),
  planId: z.string().nullable().optional(),
  expiryDate: z.string().optional().default(''),
  daysLeft: z.coerce.number().optional().default(0),
  lastPaymentDate: z.string().optional().default(''),
  due: z.coerce.number().optional(),
  planPriceMinor: z.coerce.number().optional(),
  phone: z.string().optional(),
  isSeatReleased: z.boolean().optional(),
  status: z.string().optional(),
}).passthrough();

export const ManagerFinanceRenewalsListPayloadSchema = z
  .union([
    z.array(RawRenewalRowSchema),
    z.object({
      items: z.array(RawRenewalRowSchema),
    }).passthrough(),
  ])
  .transform((payload): RenewalListRecord[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row) => ({
      id: row.id,
      studentName: row.studentName ?? row.name ?? '',
      smartId: row.smartId ?? '',
      shift: row.shift ?? row.shiftName ?? '',
      plan: row.plan ?? row.planName ?? '',
      planId: row.planId ?? undefined,
      expiryDate: row.expiryDate ?? '',
      daysLeft: row.daysLeft ?? 0,
      lastPaymentDate: row.lastPaymentDate ?? '',
      due: row.due ?? row.planPriceMinor ?? 0,
      phone: row.phone,
      isSeatReleased: row.isSeatReleased ?? row.status === 'RELEASED',
    }));
  });

export const ManagerFinanceRenewalResultSchema = z.object({
  memberId: z.string(),
  newExpiryDate: z.string(),
  receiptNumber: z.string(),
  amountPaidMinor: z.coerce.number(),
  dueFeeMinor: z.coerce.number(),
  status: z.string(),
}).passthrough();

export const ManagerFinanceRenewalReminderResultSchema = z.object({
  memberId: z.string(),
  sent: z.boolean(),
}).passthrough();

export const ManagerFinanceRenewalsExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerFinanceRenewalResult = z.infer<typeof ManagerFinanceRenewalResultSchema>;
export type ManagerFinanceRenewalReminderResult = z.infer<typeof ManagerFinanceRenewalReminderResultSchema>;
export type ManagerFinanceRenewalsExportCsvResult = z.infer<typeof ManagerFinanceRenewalsExportCsvSchema>;
