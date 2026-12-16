import { z } from 'zod';

export const AdminFinanceReferralVoucherApiSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    voucherCode: z.string().optional(),
    amountMinor: z.union([z.number(), z.string()]).optional(),
    currency: z.string().optional(),
    mode: z.string().optional(),
    utrReference: z.string().nullable().optional(),
    authorizedBy: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    issuedAt: z.string().optional(),
  })
  .passthrough();

export const AdminFinanceReferralApiSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    branchId: z.string().nullable().optional(),
    referrerName: z.string().nullable().optional(),
    referrerMemberId: z.string().nullable().optional(),
    referrerCode: z.string().nullable().optional(),
    referrerPhone: z.string().nullable().optional(),
    referredMemberNames: z.array(z.string()).optional(),
    bonusEarnedMinor: z.union([z.number(), z.string()]).optional(),
    bonusEarned: z.union([z.number(), z.string()]).optional(),
    redeemedMinor: z.union([z.number(), z.string()]).optional(),
    redeemed: z.union([z.number(), z.string()]).optional(),
    balanceMinor: z.union([z.number(), z.string()]).optional(),
    balance: z.union([z.number(), z.string()]).optional(),
    currency: z.string().nullable().optional(),
    branchName: z.string().nullable().optional(),
    latestVoucher: AdminFinanceReferralVoucherApiSchema.nullable().optional(),
  })
  .passthrough();
