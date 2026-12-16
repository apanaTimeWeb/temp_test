import type { StudentMonthlyAttendanceSummary } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { z } from 'zod';

const DailyLogItemSchema = z.object({
  dayNumber: z.number(),
  dateStr: z.string(),
  dayOfWeek: z.string(),
  isSunday: z.boolean(),
  status: z.enum(['present', 'absent', 'late', 'holiday']),
  inTime: z.string(),
  outTime: z.string(),
  studyHours: z.number(),
  verificationMethod: z.string(),
});

const RawMonthlyHistoryItemSchema = z.object({
  id: z.string().optional(),
  studentId: z.string().optional(),
  smartId: z.string().optional().default('—'),
  name: z.string().optional(),
  studentName: z.string().optional(),
  initials: z.string().optional(),
  shift: z.string().optional().default('Morning'),
  seat: z.string().optional(),
  month: z.string().optional(),
  monthLabel: z.string().optional(),
  totalDays: z.number().optional(),
  totalWorkingDays: z.number().optional(),
  presentDays: z.number().optional(),
  absentDays: z.number().optional(),
  lateDays: z.number().optional(),
  holidayDays: z.number().optional(),
  attendanceRate: z.number().optional(),
  totalStudyHours: z.number().optional(),
  dailyLogs: z.array(DailyLogItemSchema).optional(),
  consecutiveAbsent: z.number().optional(),
}).passthrough();

export const ManagerAttendanceMonthlyHistoryItemSchema = RawMonthlyHistoryItemSchema.refine(
  (r) => Boolean(r.id ?? r.studentId) && Boolean(r.name ?? r.studentName),
  { message: 'Monthly history item requires id/studentId and name/studentName' },
).transform((r) => {
  const id = r.id ?? r.studentId ?? '';
  const name = r.name ?? r.studentName ?? 'Student';
  const monthlySummary: StudentMonthlyAttendanceSummary | undefined =
    Array.isArray(r.dailyLogs) && typeof r.month === 'string'
      ? {
          studentId: r.studentId ?? id,
          studentName: r.studentName ?? name,
          smartId: r.smartId,
          shift: r.shift,
          seat: r.seat ?? 'Unassigned',
          month: r.month,
          monthLabel: r.monthLabel ?? r.month,
          totalDays: r.totalDays ?? r.dailyLogs.length,
          totalWorkingDays: r.totalWorkingDays ?? 0,
          presentDays: r.presentDays ?? 0,
          absentDays: r.absentDays ?? 0,
          lateDays: r.lateDays ?? 0,
          holidayDays: r.holidayDays ?? 0,
          attendanceRate: r.attendanceRate ?? 0,
          totalStudyHours: r.totalStudyHours ?? 0,
          dailyLogs: r.dailyLogs,
        }
      : undefined;

  return {
    ...r,
    id,
    smartId: r.smartId,
    name,
    initials: r.initials ?? (name.trim().slice(0, 2).toUpperCase() || 'ST'),
    shift: r.shift,
    seat: r.seat,
    consecutiveAbsent: r.consecutiveAbsent ?? r.absentDays ?? 0,
    ...(monthlySummary ? { monthlySummary } : {}),
  };
});

export const ManagerAttendanceMonthlyHistoryListSchema = z.union([
  z.array(ManagerAttendanceMonthlyHistoryItemSchema),
  z.object({ items: z.array(ManagerAttendanceMonthlyHistoryItemSchema) }).passthrough(),
]);
