// RESPONSIBILITY: Canonical isolated test scenarios for manager QR attendance scanner (never imported in production).
import { StatusCodes } from 'http-status-codes';

export const MANAGER_ATTENDANCE_QR_SCANNER_SCENARIO_SCAN = {
  id: 'att-qr-1',
  memberId: 'mem-1',
  studentName: 'Rahul Sharma',
  smartId: 'LIB-001',
  seatCode: 'A-12',
  shiftName: 'Morning (06:00 - 14:00)',
  action: 'CHECK_IN' as const,
  inTime: '06:15',
  outTime: null,
  overrideApplied: false,
} as const;

export const MANAGER_ATTENDANCE_QR_SCANNER_SCENARIOS = {
  populated: [MANAGER_ATTENDANCE_QR_SCANNER_SCENARIO_SCAN],
  empty: [] as const,
  early_shift_conflict: {
    success: false as const,
    data: null,
    statusCode: StatusCodes.CONFLICT,
    error: 'MANAGER_QR_SCAN_CONFLICT',
    errorCode: 'MANAGER_QR_SCAN_CONFLICT',
    requestId: 'req-qr-early',
    message: '[EARLY_SHIFT]|Vikas|LIB-005|Evening|18:00 - 22:00|08:30 AM|9.5',
  },
  check_out: {
    id: 'att-qr-2',
    memberId: 'mem-1',
    studentName: 'Rahul Sharma',
    smartId: 'LIB-001',
    seat: 'A-12',
    shift: 'Morning',
    action: 'CHECK_OUT' as const,
    inTime: '06:15',
    outTime: '14:00',
    overrideApplied: false,
  },
  override_applied: {
    id: 'att-qr-3',
    memberId: 'mem-5',
    studentName: 'Vikas',
    smartId: 'LIB-005',
    seat: 'B-04',
    shift: 'Evening',
    action: 'CHECK_IN' as const,
    inTime: '08:30',
    outTime: null,
    overrideApplied: true,
  },
} as const;
