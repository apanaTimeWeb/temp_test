// RESPONSIBILITY: Zod boundary validation schemas matching the backend monthly attendance history DTOs and domain.

import type { StudentMonthlyAttendanceSummary } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { z } from 'zod';

const DailyLogItemSchema = z.object({
  dayNumber: z.number(),
  dateStr: z.string(),
  dayOfWeek: z.string(),
  isSunday: z.boolean(),
  status: z.enum(['present', 'absent', 'late', 'holiday', 'leave']),
  inTime: z.string(),
  outTime: z.string(),
  studyHours: z.number(),
  verificationMethod: z.string(),
});

const RawMonthlyHistoryItemSchema = z.object({
  id: z.string().optional(),
  studentId: z.string().optional(),
  smartId: z.string().optional(),
  name: z.string().optional(),
  studentName: z.string().optional(),
  memberStatus: z.string().optional(),
  initials: z.string().optional(),
  shift: z.string().optional(),
  seat: z.string().optional(),
  month: z.string().optional(),
  monthLabel: z.string().optional(),
  totalDays: z.number().optional(),
  totalWorkingDays: z.number().optional(),
  presentDays: z.number().optional(),
  absentDays: z.number().optional(),
  lateDays: z.number().optional(),
  holidayDays: z.number().optional(),
  leaveDays: z.number().optional(),
  attendanceRate: z.number().optional(),
  totalStudyHours: z.number().optional(),
  dailyLogs: z.array(DailyLogItemSchema).optional(),
  consecutiveAbsent: z.number().optional(),
});

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export const ManagerAttendanceMonthlyHistoryItemSchema = RawMonthlyHistoryItemSchema.refine(
  (r) => Boolean(r.id ?? r.studentId) && Boolean(r.name ?? r.studentName),
  { message: 'Monthly history item requires id/studentId and name/studentName' },
).transform((r) => {
  const id = r.id ?? r.studentId ?? '';
  const name = r.name ?? r.studentName ?? '';
  const smartId = r.smartId ?? '';
  const shift = r.shift ?? '';
  const seat = r.seat ?? '';

  const monthlySummary: StudentMonthlyAttendanceSummary | undefined =
    Array.isArray(r.dailyLogs) && typeof r.month === 'string'
      ? {
          studentId: r.studentId ?? id,
          studentName: r.studentName ?? name,
          smartId,
          ...(r.memberStatus ? { memberStatus: r.memberStatus.toUpperCase() } : {}),
          shift,
          seat,
          month: r.month,
          monthLabel: r.monthLabel ?? r.month,
          totalDays: r.totalDays ?? r.dailyLogs.length,
          totalWorkingDays: r.totalWorkingDays ?? 0,
          presentDays: r.presentDays ?? 0,
          absentDays: r.absentDays ?? 0,
          lateDays: r.lateDays ?? 0,
          holidayDays: r.holidayDays ?? 0,
          leaveDays: r.leaveDays ?? 0,
          attendanceRate: r.attendanceRate ?? 0,
          totalStudyHours: r.totalStudyHours ?? 0,
          dailyLogs: r.dailyLogs,
        }
      : undefined;

  return {
    ...r,
    id,
    smartId,
    name,
    initials: r.initials ?? deriveInitials(name),
    shift,
    seat: r.seat,
    status: null,
    inTime: '',
    outTime: '',
    consecutiveAbsent: r.consecutiveAbsent ?? r.absentDays ?? 0,
    ...(monthlySummary ? { monthlySummary } : {}),
  };
});

export const ManagerAttendanceMonthlyHistoryListSchema = z.union([
  z.array(ManagerAttendanceMonthlyHistoryItemSchema),
  z.object({ items: z.array(ManagerAttendanceMonthlyHistoryItemSchema) }),
]);

export const ManagerAttendanceMonthlyHistoryCsvExportSchema = z.object({
  filename: z.string().min(1),
  csv: z.string(),
  count: z.number().int().min(0),
  totalMatching: z.number().int().min(0).optional(),
  truncated: z.boolean().optional(),
});
