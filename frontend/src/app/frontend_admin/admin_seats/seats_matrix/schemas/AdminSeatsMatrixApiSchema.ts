import { z } from "zod";

const optionalTrimmedString = z.preprocess(
  (value) => (value === null || (typeof value === 'string' && value.trim() === '') ? undefined : value),
  z.string().trim().optional(),
);

export const AdminSeatMatrixSeatApiSchema = z.object({
  id: z.union([z.string().trim().min(1), z.number().int().safe().nonnegative()]).transform(String).optional(),
  seatNumber: z.string().trim().min(1),
  isActive: z.boolean(),
  zoneLabel: optionalTrimmedString,
  hardwareStatus: optionalTrimmedString,
  status: optionalTrimmedString,
  student: optionalTrimmedString,
  smartId: optionalTrimmedString,
  phone: optionalTrimmedString,
  shift: optionalTrimmedString,
  plan: optionalTrimmedString,
  locker: optionalTrimmedString,
  validFrom: optionalTrimmedString,
  expiry: optionalTrimmedString,
}).passthrough();

export const AdminSeatMatrixSeatListSchema = z.array(AdminSeatMatrixSeatApiSchema);
