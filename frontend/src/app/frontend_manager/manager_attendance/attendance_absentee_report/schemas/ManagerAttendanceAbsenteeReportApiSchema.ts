import { z } from 'zod';

export const ManagerAttendanceAbsenteeItemSchema = z.object({
  id: z.string().optional(),
  memberId: z.string().optional(),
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
  leaveReason: z.string().optional().nullable(),
  leaveDuration: z.string().optional().nullable(),
}).passthrough();

export const ManagerAttendanceAbsenteeListSchema = z.union([
  z.array(ManagerAttendanceAbsenteeItemSchema),
  z.object({ items: z.array(ManagerAttendanceAbsenteeItemSchema) }).passthrough(),
]);

export const ManagerAttendanceAbsenteeMutationResponseSchema = z.object({
  ok: z.boolean().optional(),
}).passthrough();
