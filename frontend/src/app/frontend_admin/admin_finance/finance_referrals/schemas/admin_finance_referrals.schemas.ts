import { z } from 'zod';

export const AdminFinanceReferralApiSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    referrerName: z.string().nullable().optional(),
    referrerMemberId: z.string().nullable().optional(),
    referrerCode: z.string().nullable().optional(),
    referredMemberNames: z.array(z.string()).optional(),
    bonusEarnedMinor: z.union([z.number(), z.string()]).optional(),
    bonusEarned: z.union([z.number(), z.string()]).optional(),
    redeemedMinor: z.union([z.number(), z.string()]).optional(),
    redeemed: z.union([z.number(), z.string()]).optional(),
    balanceMinor: z.union([z.number(), z.string()]).optional(),
    balance: z.union([z.number(), z.string()]).optional(),
    branchName: z.string().nullable().optional(),
  })
  .passthrough();

export const AdminFinanceReferralVoucherApiSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    voucherCode: z.string().optional(),
    amountMinor: z.union([z.number(), z.string()]).optional(),
  })
  .passthrough();
