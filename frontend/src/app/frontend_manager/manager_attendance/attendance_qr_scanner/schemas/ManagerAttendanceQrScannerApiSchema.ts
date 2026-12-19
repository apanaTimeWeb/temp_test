// RESPONSIBILITY: Zod boundary validation schemas matching backend QR scanner DTOs and domain responses.

import { MANAGER_ATTENDANCE_QR_SCANNER_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import { z } from 'zod';

export const ManagerAttendanceQrScanRequestSchema = z.object({
  branchId: z.string().uuid().optional(),
  memberId: z.string().uuid().optional(),
  smartId: z.string().trim().min(1).max(MANAGER_ATTENDANCE_QR_SCANNER_LIMITS.SMART_ID_MAX).optional(),
  action: z.enum(['AUTO', 'CHECK_IN', 'CHECK_OUT']).optional(),
  overrideEarly: z.boolean().optional(),
});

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
