// Canonical 5 MSW/test scenarios for manager attendance_daily (tests & isolated dev only).
import { StatusCodes } from 'http-status-codes';

export const MANAGER_ATTENDANCE_DAILY_SCENARIO_ROSTER = [
  {
    id: 'att-1',
    memberId: '550e8400-e29b-41d4-a716-446655440201',
    smartId: 'LIB-101',
    memberName: 'Aarav Sharma',
    seatCode: 'A-12',
    shiftName: 'Morning',
    inTime: '06:10',
    outTime: '—',
    status: 'PRESENT',
    phone: '9876543210',
    consecutiveAbsentDays: 0,
    isOverstay: false,
    overstayMinutes: 0,
  },
  {
    id: 'att-2',
    memberId: '550e8400-e29b-41d4-a716-446655440202',
    smartId: 'LIB-102',
    memberName: 'Priya Verma',
    seatCode: 'B-04',
    shiftName: 'Morning',
    shiftEnd: '14:00',
    inTime: '06:20',
    outTime: '',
    status: 'OVERSTAY',
    isOverstay: true,
    overstayMinutes: 45,
    consecutiveAbsentDays: 0,
  },
] as const;

export const MANAGER_ATTENDANCE_DAILY_SCENARIOS = {
  ACTIVE_RECORDS: {
    success: true as const,
    statusCode: StatusCodes.OK,
    requestId: 'req_u7_active',
    message: 'ok',
    data: MANAGER_ATTENDANCE_DAILY_SCENARIO_ROSTER,
  },
  EMPTY_DATA: {
    success: true as const,
    statusCode: StatusCodes.OK,
    requestId: 'req_u7_empty',
    message: 'ok',
    data: [],
  },
  SERVER_500_ERROR: {
    success: false as const,
    statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'INTERNAL_SERVER_ERROR',
    requestId: 'req_u7_500',
    message: 'Internal server error',
    data: null,
  },
  NETWORK_TIMEOUT: {
    success: false as const,
    statusCode: StatusCodes.GATEWAY_TIMEOUT,
    error: 'TIMEOUT',
    errorCode: 'TIMEOUT',
    requestId: 'req_u7_timeout',
    message: 'Request timed out',
    data: null,
  },
  UNAUTHORIZED_401: {
    success: false as const,
    statusCode: StatusCodes.UNAUTHORIZED,
    error: 'UNAUTHORIZED',
    errorCode: 'UNAUTHORIZED',
    requestId: 'req_u7_401',
    message: 'Unauthorized',
    data: null,
  },
} as const;
