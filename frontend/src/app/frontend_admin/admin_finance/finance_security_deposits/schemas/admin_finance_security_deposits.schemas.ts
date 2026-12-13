import { z } from 'zod';

export const AdminFinanceSecurityDepositApiSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    memberName: z.string().nullable().optional(),
    studentName: z.string().nullable().optional(),
    memberCode: z.string().nullable().optional(),
    smartId: z.string().nullable().optional(),
    amountMinor: z.union([z.number(), z.string()]).optional(),
    depositAmount: z.union([z.number(), z.string()]).optional(),
    collectedBy: z.string().nullable().optional(),
    collectedDate: z.string().nullable().optional(),
    createdAt: z.string().nullable().optional(),
    deductedMinor: z.union([z.number(), z.string()]).optional(),
    deductionAmount: z.union([z.number(), z.string()]).optional(),
    deductionReason: z.string().nullable().optional(),
    status: z.string().optional(),
    refundedDate: z.string().nullable().optional(),
    seatNumber: z.union([z.string(), z.number()]).nullable().optional(),
    seat: z.union([z.string(), z.number()]).nullable().optional(),
    phone: z.string().nullable().optional(),
    branchName: z.string().nullable().optional(),
    branch: z.string().nullable().optional(),
  })
  .passthrough();

export const AdminFinanceSecurityDepositSettleApiSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    status: z.string().optional(),
  })
  .passthrough();
