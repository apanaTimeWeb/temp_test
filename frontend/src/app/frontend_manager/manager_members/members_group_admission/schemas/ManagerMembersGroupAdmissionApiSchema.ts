import { z } from 'zod';

export const ManagerMembersGroupBatchItemSchema = z.object({
  id: z.string().optional(),
  batchId: z.string().optional(),
  groupName: z.string().nullable().optional(),
  batchName: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  memberCount: z.coerce.number().optional(),
  count: z.coerce.number().optional(),
  shiftName: z.string().nullable().optional(),
  shift: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
});

export const ManagerMembersGroupBatchListSchema = z.union([
  z.array(ManagerMembersGroupBatchItemSchema),
  z.object({ items: z.array(ManagerMembersGroupBatchItemSchema) }),
]);

export const ManagerMembersGroupOptionsSchema = z.object({
  branchId: z.string().optional(),
  branches: z.array(z.object({ id: z.string(), name: z.string().optional() })).optional(),
  plans: z.array(z.object({
    id: z.string(),
    name: z.string(),
    priceMinor: z.number().optional(),
    price_minor: z.number().optional(),
  })).optional(),
  shifts: z.array(z.object({ id: z.string(), name: z.string() })).optional(),
  availableSeats: z.array(z.object({
    id: z.string(),
    seatCode: z.string().optional(),
    seat_code: z.string().optional(),
    status: z.string().optional(),
  })).optional(),
  seats: z.array(z.object({
    id: z.string(),
    seatCode: z.string().optional(),
    seat_code: z.string().optional(),
    status: z.string().optional(),
  })).optional(),
  availableLockers: z.array(z.object({
    id: z.string(),
    lockerCode: z.string(),
    keyNumber: z.string().nullable().optional(),
    status: z.string().optional(),
  })).optional(),
});

export const ManagerMembersGroupCreateResponseSchema = z.object({
  id: z.string().optional(),
  batchId: z.string().optional(),
});
