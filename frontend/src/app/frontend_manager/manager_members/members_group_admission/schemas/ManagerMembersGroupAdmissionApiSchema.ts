import { z } from 'zod';

export const ManagerMembersGroupBatchItemSchema = z.object({
  id: z.string().optional(),
  batchId: z.string().optional(),
  groupName: z.string().optional(),
  batchName: z.string().optional(),
  createdAt: z.string().optional(),
  date: z.string().optional(),
  memberCount: z.number().optional(),
  count: z.number().optional(),
  shiftName: z.string().optional(),
  shift: z.string().optional(),
  status: z.string().optional(),
}).passthrough();

export const ManagerMembersGroupBatchListSchema = z.union([
  z.array(ManagerMembersGroupBatchItemSchema),
  z.object({ items: z.array(ManagerMembersGroupBatchItemSchema) }).passthrough(),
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
}).passthrough();

export const ManagerMembersGroupCreateResponseSchema = z.object({
  id: z.string().optional(),
  batchId: z.string().optional(),
}).passthrough();
