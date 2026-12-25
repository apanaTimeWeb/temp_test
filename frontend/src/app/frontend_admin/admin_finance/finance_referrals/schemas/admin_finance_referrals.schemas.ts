import { z } from 'zod';

export const AdminFinanceReferralVoucherApiSchema = z
  .object({
    id: z.union([z.string().min(1), z.number().finite()]).optional(),
    voucherCode: z.string().min(1).optional(),
    amountMinor: z.union([z.number().finite(), z.string()]).optional(),
    currency: z.string().optional(),
    mode: z.string().optional(),
    utrReference: z.string().nullable().optional(),
    studentUpi: z.string().nullable().optional(),
    subChannel: z.string().nullable().optional(),
    invoiceCreditNote: z.string().nullable().optional(),
    authorizedBy: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    issuedAt: z.string().optional(),
  })
  .passthrough()
  .refine(
    (voucher) =>
      voucher.id !== undefined ||
      (typeof voucher.voucherCode === 'string' && voucher.voucherCode.trim().length > 0),
    { message: 'Referral voucher payload must include id or voucherCode.' },
  );

export const AdminFinanceReferralApiSchema = z
  .object({
    id: z.union([z.string().min(1), z.number().finite()]),
    branchId: z.string().nullable().optional(),
    referrerName: z.string().nullable().optional(),
    referrerMemberId: z.string().nullable().optional(),
    referrerCode: z.string().nullable().optional(),
    referrerPhone: z.string().nullable().optional(),
    referredMemberNames: z.array(z.string()).optional(),
    bonusEarnedMinor: z.union([z.number().finite(), z.string()]).optional(),
    bonusEarned: z.union([z.number().finite(), z.string()]).optional(),
    redeemedMinor: z.union([z.number().finite(), z.string()]).optional(),
    redeemed: z.union([z.number().finite(), z.string()]).optional(),
    balanceMinor: z.union([z.number().finite(), z.string()]).optional(),
    balance: z.union([z.number().finite(), z.string()]).optional(),
    currency: z.string().nullable().optional(),
    branchName: z.string().nullable().optional(),
    latestVoucher: AdminFinanceReferralVoucherApiSchema.nullable().optional(),
  })
  .passthrough();

export const AdminFinanceReferralsListResponseSchema = z.union([
  z.array(AdminFinanceReferralApiSchema),
  z.object({ items: z.array(AdminFinanceReferralApiSchema) }).passthrough(),
]);
