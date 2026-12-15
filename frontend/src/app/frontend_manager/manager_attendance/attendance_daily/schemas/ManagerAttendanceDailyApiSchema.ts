import { z } from 'zod';

export const ManagerAttendanceDailyRecordItemSchema = z.object({
  id: z.string().optional(),
  memberId: z.string().optional(),
  smartId: z.string().optional(),
  memberCode: z.string().optional(),
  name: z.string().optional(),
  studentName: z.string().optional(),
  memberName: z.string().optional(),
  seat: z.string().optional().nullable(),
  seatCode: z.string().optional().nullable(),
  shift: z.string().optional().nullable(),
  shiftName: z.string().optional().nullable(),
  shiftEnd: z.string().optional().nullable(),
  inTime: z.string().optional().nullable(),
  outTime: z.string().optional().nullable(),
  status: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  isOverstay: z.boolean().optional().nullable(),
  overstayMinutes: z.number().optional().nullable(),
  consecutiveAbsent: z.number().optional().nullable(),
  consecutiveAbsentDays: z.number().optional().nullable(),
}).passthrough();

export const ManagerAttendanceDailyListApiSchema = z.union([
  z.array(ManagerAttendanceDailyRecordItemSchema),
  z.object({ items: z.array(ManagerAttendanceDailyRecordItemSchema) }).passthrough(),
]);

export const ManagerAttendanceDailyBulkMarkResponseSchema = z.union([
  z.array(ManagerAttendanceDailyRecordItemSchema),
  z.object({
    updatedCount: z.number().optional(),
  }).passthrough(),
]);
