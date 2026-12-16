import { z } from 'zod';

export const ManagerAttendanceQrScanResponseSchema = z
  .object({
    id: z.string().optional(),
    memberId: z.string().optional(),
    studentName: z.string().optional(),
    memberName: z.string().optional(),
    smartId: z.string().optional(),
    memberCode: z.string().optional(),
    seatCode: z.string().optional().nullable(),
    seat: z.string().optional().nullable(),
    shiftName: z.string().optional().nullable(),
    shift: z.string().optional().nullable(),
    shiftWindow: z.string().optional().nullable(),
    attendanceDate: z.string().optional(),
    action: z.enum(['CHECK_IN', 'CHECK_OUT']).optional(),
    status: z.string().optional(),
    inTime: z.string().optional().nullable(),
    outTime: z.string().optional().nullable(),
    overrideApplied: z.boolean().optional(),
  })
  .passthrough();

export const ManagerAttendanceQrRecentScansResponseSchema = z.array(ManagerAttendanceQrScanResponseSchema);
