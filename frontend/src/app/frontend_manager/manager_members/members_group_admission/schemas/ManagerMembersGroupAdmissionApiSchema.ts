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
    comparePriceMinor: z.number().nullable().optional(),
    applicableShiftIds: z.array(z.string()).optional(),
    shiftSelectionMode: z.string().optional(),
  })).optional(),
  shifts: z.array(z.object({ id: z.string(), name: z.string() })).optional(),
  availableSeats: z.array(z.object({
    id: z.string(),
    seatCode: z.string().optional(),
    seat_code: z.string().optional(),
    zoneLabel: z.string().nullable().optional(),
    zone_label: z.string().nullable().optional(),
    status: z.string().optional(),
  })).optional(),
  seats: z.array(z.object({
    id: z.string(),
    seatCode: z.string().optional(),
    seat_code: z.string().optional(),
    zoneLabel: z.string().nullable().optional(),
    zone_label: z.string().nullable().optional(),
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

export const ManagerMembersGroupBatchDetailSchema = z.object({
  id: z.string(),
  branchId: z.string().optional(),
  groupName: z.string(),
  organizationName: z.string().nullable().optional(),
  coordinatorName: z.string().optional(),
  coordinatorPhone: z.string().optional(),
  planId: z.string().optional(),
  memberCount: z.coerce.number().optional(),
  discountMinor: z.coerce.number().optional(),
  totalFeeMinor: z.coerce.number().optional(),
  dueMinor: z.coerce.number().optional(),
  currency: z.string().optional(),
  status: z.string(),
  shiftName: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
  members: z.array(z.object({
    id: z.string(),
    smartId: z.string(),
    name: z.string(),
    phone: z.string(),
    seatId: z.string().nullable().optional(),
    shiftId: z.string().nullable().optional(),
    status: z.string(),
  })).optional(),
});

export type ManagerMembersGroupBatchDetail = z.infer<typeof ManagerMembersGroupBatchDetailSchema>;
