import { z } from 'zod';

export const ManagerAttendanceQrScanResponseSchema = z.object({
  studentName: z.string().optional(),
  memberName: z.string().optional(),
  smartId: z.string().optional(),
  memberCode: z.string().optional(),
  seatCode: z.string().optional().nullable(),
  seat: z.string().optional().nullable(),
  shiftName: z.string().optional().nullable(),
  shift: z.string().optional().nullable(),
}).passthrough();
