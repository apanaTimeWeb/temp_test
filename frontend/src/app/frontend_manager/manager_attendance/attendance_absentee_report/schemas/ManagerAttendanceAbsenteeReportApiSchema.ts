// RESPONSIBILITY: Strict Zod boundary validation for absentee report API responses (zero passthrough).

import { MANAGER_ATTENDANCE_ABSENTEE_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/constants/ManagerAttendanceAbsenteeReportConstants';
import { z } from 'zod';

export const ManagerAttendanceAbsenteeItemSchema = z.object({
  id: z.string().optional(),
  memberId: z.string().optional(),
  branchId: z.string().optional().nullable(),
  name: z.string().optional(),
  smartId: z.string().optional(),
  memberCode: z.string().optional(),
  shift: z.string().optional().nullable(),
  shiftName: z.string().optional().nullable(),
  daysAbsent: z.number().optional().nullable(),
  consecutiveAbsentDays: z.number().optional().nullable(),
  lastSeen: z.string().optional().nullable(),
  lastAttendanceDate: z.string().optional().nullable(),
  parentPhone: z.string().optional().nullable(),
  emergencyContact: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  parentEmail: z.string().optional().nullable(),
  parentNotified: z.boolean().optional().nullable(),
  notified: z.boolean().optional().nullable(),
  alerted: z.boolean().optional().nullable(),
  excused: z.boolean().optional().nullable(),
  leaveReason: z.string().max(MANAGER_ATTENDANCE_ABSENTEE_LIMITS.LEAVE_REASON_MAX).optional().nullable(),
  leaveDuration: z.string().max(MANAGER_ATTENDANCE_ABSENTEE_LIMITS.LEAVE_DURATION_MAX).optional().nullable(),
});

export const ManagerAttendanceAbsenteeListSchema = z.union([
  z.array(ManagerAttendanceAbsenteeItemSchema),
  z.object({ items: z.array(ManagerAttendanceAbsenteeItemSchema) }),
]);

export const ManagerAttendanceAbsenteeMutationResponseSchema = z.object({
  ok: z.boolean().optional(),
  notifiedCount: z.number().optional(),
  memberId: z.string().optional(),
  branchId: z.string().optional().nullable(),
  smartId: z.string().optional(),
  name: z.string().optional(),
  shift: z.string().optional().nullable(),
  daysAbsent: z.number().optional().nullable(),
  lastSeen: z.string().optional().nullable(),
  parentPhone: z.string().optional().nullable(),
  parentEmail: z.string().optional().nullable(),
  parentNotified: z.boolean().optional().nullable(),
  excused: z.boolean().optional().nullable(),
  leaveReason: z.string().optional().nullable(),
  leaveDuration: z.string().optional().nullable(),
});

export const ManagerAttendanceAbsenteeExportCsvSchema = z.object({
  filename: z.string().min(1),
  csv: z.string(),
  count: z.coerce.number().int().min(0),
});

export type ManagerAttendanceAbsenteeExportCsvResult = z.infer<
  typeof ManagerAttendanceAbsenteeExportCsvSchema
>;
