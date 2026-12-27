import { z } from 'zod';

export const AdminFinanceSecurityDepositApiSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    memberName: z.string().nullable().optional(),
    studentName: z.string().nullable().optional(),
    memberCode: z.string().nullable().optional(),
    smartId: z.string().nullable().optional(),
    depositAmountMinor: z.union([z.number(), z.string()]).optional(),
    amountMinor: z.union([z.number(), z.string()]).optional(),
    depositAmount: z.union([z.number(), z.string()]).optional(),
    currency: z.string().nullable().optional(),
    collectedBy: z.string().nullable().optional(),
    collectedDate: z.string().nullable().optional(),
    createdAt: z.string().nullable().optional(),
    deductionAmountMinor: z.union([z.number(), z.string()]).optional(),
    deductedMinor: z.union([z.number(), z.string()]).optional(),
    deductionAmount: z.union([z.number(), z.string()]).optional(),
    deductionReason: z.string().nullable().optional(),
    status: z.string().optional(),
    refundedDate: z.string().nullable().optional(),
    seatCode: z.union([z.string(), z.number()]).nullable().optional(),
    seatNumber: z.union([z.string(), z.number()]).nullable().optional(),
    seat: z.union([z.string(), z.number()]).nullable().optional(),
    studentPhone: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    branchName: z.string().nullable().optional(),
    branch: z.string().nullable().optional(),
    lostKeyFeeMinor: z.union([z.number(), z.string()]).nullable().optional(),
    lostKeyFeeMinorText: z.union([z.number(), z.string()]).nullable().optional(),
  })
  .passthrough();

export const AdminFinanceSecurityDepositMemberOptionSchema = z.object({
  id: z.string(),
  branchId: z.string().optional(),
  name: z.string(),
  memberCode: z.string().nullable().optional(),
  status: z.string().optional(),
});

export const AdminFinanceSecurityDepositSettleApiSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    status: z.string().optional(),
  })
  .passthrough();
