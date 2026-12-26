// RESPONSIBILITY: Strict Zod boundary validation for daily attendance API responses (zero passthrough).

import { z } from 'zod';

export const ManagerAttendanceDailyRecordItemSchema = z.object({
  id: z.string().optional(),
  branchId: z.string().optional().nullable(),
  memberId: z.string().optional(),
  smartId: z.string().optional(),
  memberCode: z.string().optional(),
  name: z.string().optional(),
  studentName: z.string().optional(),
  memberName: z.string().optional(),
  attendanceDate: z.string().optional().nullable(),
  seat: z.string().optional().nullable(),
  seatCode: z.string().optional().nullable(),
  shift: z.string().optional().nullable(),
  shiftName: z.string().optional().nullable(),
  shiftEnd: z.string().optional().nullable(),
  inTime: z.string().optional().nullable(),
  outTime: z.string().optional().nullable(),
  checkInMethod: z.string().optional().nullable(),
  status: z.string().optional().nullable(),
  excused: z.boolean().optional().nullable(),
  leaveReason: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  isOverstay: z.boolean().optional().nullable(),
  overstayMinutes: z.number().optional().nullable(),
  consecutiveAbsent: z.number().optional().nullable(),
  consecutiveAbsentDays: z.number().optional().nullable(),
  isTurnoverVerified: z.boolean().optional().nullable(),
  turnoverVerifiedAt: z.string().optional().nullable(),
  businessDate: z.string().optional().nullable(),
  businessTime: z.string().optional().nullable(),
});

export const ManagerAttendanceDailyListApiSchema = z.union([
  z.array(ManagerAttendanceDailyRecordItemSchema),
  z.object({ items: z.array(ManagerAttendanceDailyRecordItemSchema) }),
]);

export const ManagerAttendanceDailyBulkMarkResponseSchema = z.union([
  z.array(ManagerAttendanceDailyRecordItemSchema),
  z.object({ updatedCount: z.number().optional() }),
]);

export const ManagerAttendanceDailyExportCsvSchema = z.object({
  filename: z.string().min(1),
  csv: z.string(),
  count: z.coerce.number().int().min(0),
  totalMatching: z.coerce.number().int().min(0).optional(),
  truncated: z.boolean().optional(),
});

export type ManagerAttendanceDailyExportCsvResult = z.infer<
  typeof ManagerAttendanceDailyExportCsvSchema
>;
