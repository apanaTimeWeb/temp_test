import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { mapManagerLockerRow } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementMapper';
import { z } from 'zod';

const RawLockerSchema = z.object({}).passthrough();

export const ManagerLockersManagementItemSchema = RawLockerSchema.transform((row): Locker =>
  mapManagerLockerRow(row),
);

export const ManagerLockersManagementListSchema = z
  .union([
    z.array(RawLockerSchema),
    z.object({ items: z.array(RawLockerSchema) }).passthrough(),
  ])
  .transform((payload): Locker[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row) => mapManagerLockerRow(row));
  });

const RawLockerMemberOptionSchema = z.object({
  id: z.string().optional(),
  smartId: z.string().optional(),
  memberCode: z.string().optional(),
  name: z.string().optional(),
  exam: z.string().optional(),
  plan: z.string().optional(),
}).passthrough();

export const ManagerLockersManagementMemberOptionsSchema = z
  .union([
    z.array(RawLockerMemberOptionSchema),
    z.object({ items: z.array(RawLockerMemberOptionSchema) }).passthrough(),
  ])
  .transform((payload) => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((r) => ({
      uuid: typeof r.id === 'string' ? r.id : '',
      smartId: String(r.smartId ?? r.memberCode ?? r.id ?? ''),
      name: String(r.name ?? 'Member'),
      exam: String(r.exam ?? 'General'),
      plan: String(r.plan ?? 'Active Plan'),
    }));
  });

export const ManagerLockersManagementPolicySchema = z
  .object({
    id: z.string(),
    branchId: z.string().nullable(),
    source: z.enum(['branch', 'library']),
    monthlyRentMinor: z.number(),
    securityDepositMinor: z.number(),
    lostKeyFeeMinor: z.number(),
    lateFeePerDayMinor: z.number(),
    currency: z.string(),
  })
  .nullable();
