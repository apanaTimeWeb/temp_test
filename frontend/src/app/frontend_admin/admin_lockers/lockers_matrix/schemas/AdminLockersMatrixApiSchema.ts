import { z } from "zod";

export const AdminLockersLockerApiSchema = z.object({
  id: z.union([z.string().trim().min(1), z.number().int().safe().nonnegative()]).transform(String).optional(),
  lockerNumber: z.string().trim().min(1),
  isActive: z.boolean(),
}).passthrough();

export const AdminLockersLockerListSchema = z.array(AdminLockersLockerApiSchema);

export const AdminLockersPolicySchema = z.object({
  id: z.string(),
  libraryId: z.string().optional(),
  branchId: z.string().nullable().optional(),
  monthlyRentMinor: z.union([z.string(), z.number()]).transform(String),
  securityDepositMinor: z.union([z.string(), z.number()]).transform(String),
  lostKeyFeeMinor: z.union([z.string(), z.number()]).transform(String),
  lateFeePerDayMinor: z.union([z.string(), z.number()]).transform(String),
  currency: z.string().default('INR'),
  updatedAt: z.string().optional(),
}).passthrough();
