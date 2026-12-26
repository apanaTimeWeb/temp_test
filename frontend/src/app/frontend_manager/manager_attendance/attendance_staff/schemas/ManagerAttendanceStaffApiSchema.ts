// RESPONSIBILITY: Strict Zod response and leave-request form schemas for manager attendance_staff (U29-B10).

import {
  STAFF_ATTENDANCE_STATUSES,
  STAFF_LEAVE_MAX_DAYS,
  STAFF_LEAVE_TYPES,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/constants/ManagerAttendanceStaffConstants';
import { z } from 'zod';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const ManagerStaffRosterItemSchema = z.object({
  id: z.string().min(1),
  staffCode: z.string().nullable(),
  name: z.string().min(1),
  roleLabel: z.string(),
  status: z.string(),
  shiftType: z.string().nullable().optional(),
  shiftTiming: z.string().nullable().optional(),
  daysActive: z.array(z.string()).optional(),
});

export const ManagerStaffAttendanceRecordSchema = z.object({
  id: z.string().min(1),
  staffId: z.string().min(1),
  staffName: z.string(),
  attendanceDate: z.string().regex(ISO_DATE_RE),
  status: z.enum(STAFF_ATTENDANCE_STATUSES),
  checkInAt: z.string().nullable(),
  checkOutAt: z.string().nullable(),
  totalHours: z.string(),
  shiftName: z.string().nullable(),
  note: z.string().nullable(),
});

export const ManagerStaffLeaveRecordSchema = z.object({
  id: z.string().min(1),
  staffId: z.string().min(1),
  staffName: z.string(),
  fromDate: z.string().regex(ISO_DATE_RE),
  toDate: z.string().regex(ISO_DATE_RE),
  leaveType: z.string().min(1),
  daysCount: z.number().int().positive(),
  reason: z.string(),
  status: z.string().min(1),
});

export const ManagerStaffRosterListSchema = z.array(ManagerStaffRosterItemSchema);
export const ManagerStaffAttendanceListSchema = z.array(ManagerStaffAttendanceRecordSchema);
export const ManagerStaffLeaveListSchema = z.array(ManagerStaffLeaveRecordSchema);

export const ManagerStaffLeaveFormSchema = z
  .object({
    staffId: z.string().uuid('Select a valid staff member'),
    fromDate: z.string().regex(ISO_DATE_RE, 'Use YYYY-MM-DD format'),
    toDate: z.string().regex(ISO_DATE_RE, 'Use YYYY-MM-DD format'),
    leaveType: z.enum(STAFF_LEAVE_TYPES),
    reason: z.string().trim().min(3, 'Enter at least 3 characters').max(255, 'Maximum 255 characters'),
  })
  .superRefine((val, ctx) => {
    if (val.fromDate > val.toDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['toDate'],
        message: 'End date must be on or after start date',
      });
      return;
    }
    const fromMs = Date.parse(`${val.fromDate}T00:00:00Z`);
    const toMs = Date.parse(`${val.toDate}T00:00:00Z`);
    const days = Math.round((toMs - fromMs) / 86_400_000) + 1;
    if (days > STAFF_LEAVE_MAX_DAYS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['toDate'],
        message: `Leave cannot exceed ${STAFF_LEAVE_MAX_DAYS} days`,
      });
    }
  });

export type ManagerStaffLeaveFormValues = z.infer<typeof ManagerStaffLeaveFormSchema>;
