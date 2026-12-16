import { z } from 'zod';

export const ManagerMembersNewAdmissionBranchInfoSchema = z.object({
  branchId: z.string().min(1),
}).passthrough();

export const ManagerMembersNewAdmissionOptionsSchema = z.object({
  plans: z.array(z.object({
    id: z.string().min(1),
    name: z.string(),
    priceMinor: z.coerce.number(),
    durationDays: z.coerce.number(),
  })).default([]),
  shifts: z.array(z.object({
    id: z.string().min(1),
    name: z.string(),
  })).default([]),
  availableSeats: z.array(z.object({
    id: z.string().min(1),
    seatCode: z.string(),
  })).default([]),
  availableLockers: z.array(z.object({
    id: z.string().min(1),
    lockerCode: z.string(),
  })).default([]),
}).passthrough();

export const ManagerMembersNewAdmissionCreateResponseSchema = z.object({
  id: z.string().optional(),
  smartId: z.string().optional(),
  memberCode: z.string().optional(),
}).passthrough();
