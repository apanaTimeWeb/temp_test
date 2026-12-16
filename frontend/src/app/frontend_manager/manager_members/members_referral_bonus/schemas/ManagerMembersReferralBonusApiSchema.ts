import { z } from 'zod';

export const ManagerMembersReferralItemSchema = z.object({
  id: z.string(),
  referrer: z.string().optional().default(''),
  referred: z.string().optional().default(''),
  date: z.string().optional().default(''),
  status: z.string().optional().default('Pending'),
  bonus: z.string().optional().default('0'),
  method: z.string().optional().default('Cash'),
}).passthrough();

export const ManagerMembersReferralListSchema = z.union([
  z.array(ManagerMembersReferralItemSchema),
  z.object({ items: z.array(ManagerMembersReferralItemSchema) }).passthrough(),
]);

export const ManagerMembersReferralMemberOptionSchema = z.object({
  id: z.string().optional(),
  memberCode: z.string().optional(),
  name: z.string().optional(),
  phone: z.string().optional(),
  seatCode: z.string().optional().nullable(),
  seat: z.string().optional().nullable(),
  status: z.string().optional(),
}).passthrough();

export const ManagerMembersReferralMembersListSchema = z.union([
  z.array(ManagerMembersReferralMemberOptionSchema),
  z.object({ items: z.array(ManagerMembersReferralMemberOptionSchema) }).passthrough(),
]);

export const ManagerMembersReferralCreateResponseSchema = z.object({
  id: z.string(),
}).passthrough();

export const ManagerMembersReferralApproveResponseSchema = z.object({
  id: z.string().optional(),
  status: z.string().optional(),
}).passthrough();

export const ManagerMembersReferralDeleteResponseSchema = z.object({
  id: z.string().optional(),
  deleted: z.boolean().optional(),
}).passthrough();

export const ManagerMembersReferralExportCsvSchema = z.object({
  filename: z.string().min(1),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();
