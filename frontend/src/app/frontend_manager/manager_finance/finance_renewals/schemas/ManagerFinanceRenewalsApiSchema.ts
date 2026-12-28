import { z } from 'zod';
import type { RenewalListRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsTypes';

const RawRenewalRowSchema = z.object({
  id: z.union([z.string(), z.number()]),
  branchId: z.string().nullable().optional(),
  studentName: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  smartId: z.string().nullable().optional().default(''),
  shift: z.string().nullable().optional(),
  shiftId: z.string().nullable().optional(),
  shiftName: z.string().nullable().optional(),
  shiftMonthlyPriceMinor: z.coerce.number().optional(),
  seatCode: z.string().nullable().optional(),
  plan: z.string().nullable().optional(),
  planName: z.string().nullable().optional(),
  planId: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional().default(''),
  daysLeft: z.coerce.number().optional().default(0),
  lastPaymentDate: z.string().nullable().optional().default(''),
  due: z.coerce.number().optional(),
  dueFeeMinor: z.coerce.number().optional(),
  planPriceMinor: z.coerce.number().optional(),
  currency: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  isSeatReleased: z.boolean().optional(),
  status: z.string().nullable().optional(),
}).strict();

export const ManagerFinanceRenewalsListPayloadSchema = z
  .union([
    z.array(RawRenewalRowSchema),
    z.object({
      items: z.array(RawRenewalRowSchema),
    }).strict(),
  ])
  .transform((payload): RenewalListRecord[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row) => ({
      id: row.id,
      branchId: row.branchId ?? undefined,
      studentName: row.studentName ?? row.name ?? '',
      smartId: row.smartId ?? '',
      shift: row.shift ?? row.shiftName ?? '',
      shiftId: row.shiftId ?? undefined,
      shiftMonthlyPriceMinor: row.shiftMonthlyPriceMinor ?? undefined,
      plan: row.plan ?? row.planName ?? '',
      planId: row.planId ?? undefined,
      planPriceMinor: row.planPriceMinor ?? undefined,
      expiryDate: row.expiryDate ?? '',
      daysLeft: row.daysLeft ?? 0,
      lastPaymentDate: row.lastPaymentDate ?? '',
      due: row.due ?? row.dueFeeMinor ?? row.planPriceMinor ?? 0,
      currency: row.currency ?? '',
      status: row.status ?? undefined,
      phone: row.phone ?? undefined,
      isSeatReleased: Boolean(row.isSeatReleased),
    }));
  });

export const ManagerFinanceRenewalReleaseResultSchema = z.object({
  releasedCount: z.coerce.number().default(0),
  releasedIds: z.array(z.string()).default([]),
}).strict();

export const ManagerFinanceRenewalResultSchema = z.object({
  memberId: z.string(),
  newExpiryDate: z.string(),
  receiptNumber: z.string(),
  amountPaidMinor: z.coerce.number(),
  dueFeeMinor: z.coerce.number(),
  status: z.string(),
}).strict();

export const ManagerFinanceRenewalReminderResultSchema = z.object({
  memberId: z.string(),
  sent: z.boolean(),
}).strict();

export const ManagerFinanceRenewalsExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).strict();

export const ManagerFinanceRenewalLinkedFineSchema = z.object({
  id: z.string(),
  fineType: z.string(),
  remainingMinor: z.coerce.number(),
  currency: z.string(),
  status: z.string(),
}).strict();

export const ManagerFinanceRenewalPlanOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  durationDays: z.coerce.number(),
  priceMinor: z.coerce.number(),
  comparePriceMinor: z.coerce.number().nullable().optional(),
  applicableShiftIds: z.array(z.string()).optional().default([]),
  shiftSelectionMode: z.string().optional().default('ALL_SHIFTS'),
  currency: z.string(),
}).strict();

export type ManagerFinanceRenewalResult = z.infer<typeof ManagerFinanceRenewalResultSchema>;
export type ManagerFinanceRenewalReminderResult = z.infer<typeof ManagerFinanceRenewalReminderResultSchema>;
export type ManagerFinanceRenewalReleaseResult = z.infer<typeof ManagerFinanceRenewalReleaseResultSchema>;
export type ManagerFinanceRenewalsExportCsvResult = z.infer<typeof ManagerFinanceRenewalsExportCsvSchema>;
export type ManagerFinanceRenewalLinkedFine = z.infer<typeof ManagerFinanceRenewalLinkedFineSchema>;
export type ManagerFinanceRenewalPlanOption = z.infer<typeof ManagerFinanceRenewalPlanOptionSchema>;
