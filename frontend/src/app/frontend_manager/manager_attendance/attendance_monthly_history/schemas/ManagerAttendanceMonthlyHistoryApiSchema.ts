import { z } from 'zod';

const RawMonthlyHistoryItemSchema = z.object({
  id: z.string().optional(),
  studentId: z.string().optional(),
  smartId: z.string().optional().default('—'),
  name: z.string().optional(),
  studentName: z.string().optional(),
  initials: z.string().optional(),
  shift: z.string().optional().default('Morning'),
  consecutiveAbsent: z.number().optional(),
  absentDays: z.number().optional(),
}).passthrough();

export const ManagerAttendanceMonthlyHistoryItemSchema = RawMonthlyHistoryItemSchema.refine(
  (r) => Boolean(r.id ?? r.studentId) && Boolean(r.name ?? r.studentName),
  { message: 'Monthly history item requires id/studentId and name/studentName' },
).transform((r) => {
  const name = r.name ?? r.studentName ?? 'Student';
  return {
    ...r,
    id: r.id ?? r.studentId ?? '',
    smartId: r.smartId,
    name,
    initials: r.initials ?? (name.trim().slice(0, 2).toUpperCase() || 'ST'),
    shift: r.shift,
    consecutiveAbsent: r.consecutiveAbsent ?? r.absentDays ?? 0,
  };
});

export const ManagerAttendanceMonthlyHistoryListSchema = z.union([
  z.array(ManagerAttendanceMonthlyHistoryItemSchema),
  z.object({ items: z.array(ManagerAttendanceMonthlyHistoryItemSchema) }).passthrough(),
]);
