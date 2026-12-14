import { z } from 'zod';

export const ManagerAttendanceMonthlyHistoryItemSchema = z.object({
  id: z.string(),
  smartId: z.string(),
  name: z.string(),
  initials: z.string().optional().default('ST'),
  shift: z.string().optional().default('Morning'),
  consecutiveAbsent: z.number().optional().default(0),
}).passthrough();

export const ManagerAttendanceMonthlyHistoryListSchema = z.union([
  z.array(ManagerAttendanceMonthlyHistoryItemSchema),
  z.object({ items: z.array(ManagerAttendanceMonthlyHistoryItemSchema) }).passthrough(),
]);
