import { z } from 'zod';

export const ManagerMembersReferralItemSchema = z.object({
  id: z.string(),
  branchId: z.string().optional(),
  referrerMemberId: z.string().optional(),
  referrer: z.string().optional().default(''),
  referred: z.string().optional().default(''),
  date: z.string().optional().default(''),
  status: z.string().optional().default('Pending'),
  bonus: z.string().optional().default('0'),
  bonusMinor: z.number().int().nonnegative().optional(),
  redeemedMinor: z.number().int().nonnegative().optional(),
  balanceMinor: z.number().int().nonnegative().optional(),
  currency: z.string().optional(),
  method: z.string().optional().default('—'),
  plannedMethod: z.string().nullable().optional(),
  latestMode: z.string().nullable().optional(),
  latestVoucherId: z.string().nullable().optional(),
});

export const ManagerMembersReferralListSchema = z.union([
  z.array(ManagerMembersReferralItemSchema),
  z.object({ items: z.array(ManagerMembersReferralItemSchema) }),
]);

export const ManagerMembersReferralMemberOptionSchema = z.object({
  id: z.string().optional(),
  memberCode: z.string().nullable().optional(),
  name: z.string().optional(),
  phone: z.string().optional(),
  seatCode: z.string().optional().nullable(),
  seat: z.string().optional().nullable(),
  status: z.string().optional(),
  monthlyFeeMinor: z.union([z.string(), z.number()]).optional(),
  monthlyFee: z.number().optional(),
  planName: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
  currency: z.string().optional(),
});

export const ManagerMembersReferralMembersListSchema = z.union([
  z.array(ManagerMembersReferralMemberOptionSchema),
  z.object({ items: z.array(ManagerMembersReferralMemberOptionSchema) }),
]);

export const ManagerMembersReferralCreateResponseSchema = z.object({
  id: z.string(),
});

export const ManagerMembersReferralApproveResponseSchema = z.object({
  id: z.string().optional(),
  status: z.string().optional(),
  redeemedMinor: z.number().int().nonnegative().optional(),
  balanceMinor: z.number().int().nonnegative().optional(),
  latestVoucherId: z.string().nullable().optional(),
});

export const ManagerMembersReferralDeleteResponseSchema = z.object({
  id: z.string().optional(),
  deleted: z.boolean().optional(),
});

export const ManagerMembersReferralExportCsvSchema = z.object({
  filename: z.string().min(1),
  csv: z.string(),
  count: z.coerce.number(),
});
