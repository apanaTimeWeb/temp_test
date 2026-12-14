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
