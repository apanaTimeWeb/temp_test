import type { AdminShiftsShift } from '@/app/frontend_admin/admin_seats_shifts_lockers/shifts_management/types/AdminShiftsManagementTypes';

export const ADMIN_SHIFTS_DEMO_SHIFTS: readonly AdminShiftsShift[] = [
  { id: '1', name: 'Morning', startTime: '06:00', endTime: '12:00', occupancy: 32, capacity: 40, active: true, branchId: 'BR-001', branchName: 'Downtown Central', monthlyPrice: 700 },
  { id: '2', name: 'Afternoon', startTime: '12:00', endTime: '18:00', occupancy: 18, capacity: 40, active: true, branchId: 'BR-001', branchName: 'Downtown Central', monthlyPrice: 650 },
  { id: '3', name: 'Evening', startTime: '18:00', endTime: '22:00', occupancy: 24, capacity: 40, active: true, branchId: 'BR-002', branchName: 'Westside Branch', monthlyPrice: 700 },
  { id: '4', name: 'Night Owl Shift', startTime: '22:00', endTime: '06:00', occupancy: 12, capacity: 30, active: true, branchId: 'BR-003', branchName: 'North Hub', monthlyPrice: 600 },
  { id: '5', name: 'Early Bird Weekend', startTime: '05:00', endTime: '11:00', occupancy: 0, capacity: 35, active: false, branchId: 'BR-001', branchName: 'Downtown Central', monthlyPrice: 500 },
];

/**
 * Canonical transport-level mock scenario registry for Admin Shifts Management.
 *
 * Pass a real module-local populated fixture as `activeRecords`; the registry does not invent
 * business records, endpoints, permission rules, or DTOs. The returned values are scenario
 * descriptors/envelopes for a module-owned test adapter. They are not wired to production APIs.
 */
export const createAdminShiftsManagementScenarioCatalog = (activeRecords: unknown) => ({
  ACTIVE_RECORDS: {
    kind: 'http-response',
    status: 200,
    envelope: {
      success: true,
      message: 'Module-local populated fixture.',
      data: activeRecords,
      requestId: 'mock-active-records',
    },
  },
  EMPTY_DATA: {
    kind: 'http-response',
    status: 200,
    envelope: {
      success: true,
      message: 'No records returned by the empty-result scenario.',
      data: [],
      requestId: 'mock-empty-data',
    },
  },
  SERVER_500_ERROR: {
    kind: 'http-response',
    status: 500,
    envelope: {
      success: false,
      message: 'Simulated internal server error.',
      data: null,
      errorCode: 'ERR_INTERNAL_500',
      statusCode: 500,
      requestId: 'mock-server-500',
    },
  },
  NETWORK_TIMEOUT: {
    kind: 'delayed-http-response',
    delayMs: 15000,
    status: 504,
    envelope: {
      success: false,
      message: 'Simulated request timeout.',
      data: null,
      errorCode: 'ERR_TIMEOUT',
      statusCode: 504,
      requestId: 'mock-network-timeout',
    },
  },
  UNAUTHORIZED_401: {
    kind: 'http-response',
    status: 401,
    envelope: {
      success: false,
      message: 'Simulated unauthenticated request.',
      data: null,
      errorCode: 'ERR_UNAUTHORIZED',
      statusCode: 401,
      requestId: 'mock-unauthorized-401',
    },
  },
  FORBIDDEN_403: {
    kind: 'http-response',
    status: 403,
    envelope: {
      success: false,
      message: 'Simulated authenticated request without permission.',
      data: null,
      errorCode: 'ERR_FORBIDDEN',
      statusCode: 403,
      requestId: 'mock-forbidden-403',
    },
  },
  NETWORK_ERROR: {
    kind: 'transport-error',
    transport: 'fetch-rejection',
    message: 'Simulated network failure without an HTTP response.',
  },
  INVALID_RESPONSE: {
    kind: 'malformed-success-envelope',
    status: 200,
    envelope: {
      success: true,
      message: 'Deliberately malformed response: required data and requestId are absent.',
    },
  },
} as const);
