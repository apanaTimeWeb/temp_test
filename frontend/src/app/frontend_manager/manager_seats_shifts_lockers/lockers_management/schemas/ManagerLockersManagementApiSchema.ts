import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { mapManagerLockerRow } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementMapper';
import { z } from 'zod';

const RawLockerSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  uuid: z.string().optional(),
  backendId: z.string().optional(),
  lockerNumber: z.string().optional(),
  lockerCode: z.string().optional(),
  status: z.string().optional(),
  studentName: z.string().nullable().optional(),
  student: z.string().nullable().optional(),
  smartId: z.string().nullable().optional(),
  memberCode: z.string().nullable().optional(),
  assignedSince: z.string().nullable().optional(),
  allottedDate: z.string().nullable().optional(),
  keyNumber: z.string().nullable().optional(),
  keyNo: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
  expiry: z.string().nullable().optional(),
  seatNo: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  lostKeyReported: z.boolean().optional(),
  lostKeyFine: z.number().nullable().optional(),
  lostKeyFineMinor: z.number().nullable().optional(),
  heldDepositMinor: z.number().nullable().optional(),
}).strict();

export const ManagerLockersManagementItemSchema = RawLockerSchema.transform((row): Locker =>
  mapManagerLockerRow(row),
);

export const ManagerLockersManagementListSchema = z
  .union([
    z.array(RawLockerSchema),
    z.object({
      items: z.array(RawLockerSchema),
      total: z.number().optional(),
      page: z.number().optional(),
      limit: z.number().optional(),
    }).strict(),
  ])
  .transform((payload): Locker[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row) => mapManagerLockerRow(row));
  });

const RawLockerMemberOptionSchema = z.object({
  id: z.string().optional(),
  smartId: z.string().nullable().optional(),
  memberCode: z.string().nullable().optional(),
  name: z.string().optional(),
  exam: z.string().nullable().optional(),
  plan: z.string().nullable().optional(),
  lockerId: z.string().nullable().optional(),
}).strict();

export const ManagerLockersManagementMemberOptionsSchema = z
  .union([
    z.array(RawLockerMemberOptionSchema),
    z.object({
      items: z.array(RawLockerMemberOptionSchema),
      total: z.number().optional(),
      page: z.number().optional(),
      limit: z.number().optional(),
    }).strict(),
  ])
  .transform((payload) => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((r) => ({
      uuid: typeof r.id === 'string' ? r.id : '',
      smartId: String(r.smartId ?? r.memberCode ?? r.id ?? ''),
      name: String(r.name ?? 'Member'),
      exam: String(r.exam ?? ''),
      plan: String(r.plan ?? ''),
    }));
  });

export const ManagerLockersManagementPolicySchema = z
  .object({
    id: z.string(),
    branchId: z.string().nullable(),
    source: z.enum(['branch', 'library', 'pricing_rules']),
    monthlyRentMinor: z.number(),
    securityDepositMinor: z.number(),
    lostKeyFeeMinor: z.number(),
    lateFeePerDayMinor: z.number(),
    currency: z.string(),
  })
  .nullable();
