import { z } from 'zod';

/** Runtime Zod schema for a single member directory item returned by the backend. */
export const ManagerMembersDirectoryApiItemSchema = z.object({
  id: z.string().min(1),
  memberCode: z.string().optional().nullable(),
  smartId: z.string().optional().nullable(),
  name: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  planName: z.string().optional().nullable(),
  type: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  status: z.string().optional().nullable(),
  joinDate: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  seatNumber: z.string().optional().nullable(),
  seat: z.string().optional().nullable(),
  shiftName: z.string().optional().nullable(),
  shift: z.string().optional().nullable(),
  floor: z.string().optional().nullable(),
  lockerNumber: z.string().optional().nullable(),
  locker: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  dob: z.string().optional().nullable(),
  gender: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
  college: z.string().optional().nullable(),
  preparationFor: z.string().optional().nullable(),
  paymentMode: z.string().optional().nullable(),
  remarks: z.string().optional().nullable(),
  guardian: z.string().optional().nullable(),
  emergencyContact: z.string().optional().nullable(),
  referralPoints: z.number().optional().nullable(),
  referredBy: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  isFrozen: z.boolean().optional().nullable(),
  securityDeposit: z.number().optional().nullable(),
  securityDepositMinor: z.number().optional().nullable(),
});

/** Runtime Zod schema for directory list endpoint (`ApiSuccess<T[]>` or `{ items: T[] }`). */
export const ManagerMembersDirectoryListApiSchema = z.union([
  z.array(ManagerMembersDirectoryApiItemSchema),
  z.object({
    items: z.array(ManagerMembersDirectoryApiItemSchema),
  }),
]);

/** Runtime Zod schema for CSV export endpoint. */
export const ManagerMembersDirectoryExportCsvApiSchema = z.object({
  filename: z.string().min(1),
  csv: z.string(),
  count: z.number().int().nonnegative(),
  truncated: z.boolean().optional(),
});
