// Canonical 5 MSW/test scenarios for manager attendance_absentee_report (tests & isolated dev only).

export const MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIO_LIST = [
  {
    id: '550e8400-e29b-41d4-a716-446655440101',
    memberId: '550e8400-e29b-41d4-a716-446655440101',
    smartId: 'LIB-101',
    name: 'Aarav Sharma',
    shiftName: 'Morning',
    consecutiveAbsentDays: 5,
    lastAttendanceDate: '2026-03-25',
    parentPhone: '9876543210',
    parentEmail: 'parent1@example.com',
    alerted: false,
    excused: false,
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440102',
    memberId: '550e8400-e29b-41d4-a716-446655440102',
    smartId: 'LIB-102',
    name: 'Sneha Patel',
    shiftName: 'Morning',
    consecutiveAbsentDays: 8,
    lastAttendanceDate: '2026-03-22',
    parentPhone: '9700005678',
    parentEmail: 'parent2@example.com',
    alerted: false,
    excused: false,
  },
] as const;

export const MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIOS = {
  ACTIVE_RECORDS: {
    success: true as const,
    statusCode: 200,
    requestId: 'req_u6_active',
    message: 'ok',
    data: MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIO_LIST,
  },
  EMPTY_DATA: {
    success: true as const,
    statusCode: 200,
    requestId: 'req_u6_empty',
    message: 'ok',
    data: [],
  },
  SERVER_500_ERROR: {
    success: false as const,
    statusCode: 500,
    errorCode: 'INTERNAL_SERVER_ERROR',
    requestId: 'req_u6_500',
    message: 'Internal server error',
    data: null,
  },
  NETWORK_TIMEOUT: {
    success: false as const,
    statusCode: 504,
    errorCode: 'TIMEOUT',
    requestId: 'req_u6_timeout',
    message: 'Request timed out',
    data: null,
  },
  UNAUTHORIZED_401: {
    success: false as const,
    statusCode: 401,
    errorCode: 'UNAUTHORIZED',
    requestId: 'req_u6_401',
    message: 'Unauthorized',
    data: null,
  },
} as const;
