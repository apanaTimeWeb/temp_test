import { z } from 'zod';

export const AdminAutoSuspendRuleSchema = z
  .object({
    id: z.string().optional(),
    branchId: z.string().optional(),
    overdueGraceDays: z.number().optional(),
    graceDays: z.number().optional(),
    daysBeforeSuspend: z.number().optional(),
    maxConsecutiveAbsentDays: z.number().optional(),
    absenteeThresholdDays: z.number().optional(),
    releaseSeatOnSuspend: z.boolean().optional(),
    autoReleaseSeat: z.boolean().optional(),
    enabled: z.boolean().optional(),
    sendWhatsappWarning: z.boolean().optional(),
  })
  .passthrough();

export const AdminSuspendedMemberSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    fullName: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    smartId: z.string().nullable().optional(),
    memberCode: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    seatNumber: z.union([z.string(), z.number()]).nullable().optional(),
    shiftName: z.string().nullable().optional(),
    shift: z.string().nullable().optional(),
    branchId: z.string().nullable().optional(),
    branchName: z.string().nullable().optional(),
    duesAmount: z.union([z.number(), z.string()]).nullable().optional(),
    dueAmount: z.union([z.number(), z.string()]).nullable().optional(),
    currency: z.string().nullable().optional(),
    daysOverdue: z.union([z.number(), z.string()]).nullable().optional(),
    overdueDays: z.union([z.number(), z.string()]).nullable().optional(),
    status: z.string().optional(),
    planName: z.string().nullable().optional(),
    suspendedSince: z.string().nullable().optional(),
    updatedAt: z.string().nullable().optional(),
    createdAt: z.string().nullable().optional(),
  })
  .passthrough();

export const AdminAutoSuspendExecuteResponseSchema = z
  .object({
    suspendedCount: z.number().optional(),
  })
  .passthrough();
