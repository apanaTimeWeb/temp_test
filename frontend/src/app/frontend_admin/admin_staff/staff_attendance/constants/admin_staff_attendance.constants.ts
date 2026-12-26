// RESPONSIBILITY: HTTP status, shift definitions, status badge variants, and structural skeleton constants owned by admin_staff / staff_attendance.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_STAFF_ATTENDANCE_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_STAFF_SHIFTS = [
  { id: 'shift-morning', name: 'Morning Shift', timing: '07:00 AM - 03:00 PM', code: 'MORNING' },
  { id: 'shift-evening', name: 'Evening Shift', timing: '03:00 PM - 11:00 PM', code: 'EVENING' },
  { id: 'shift-night', name: 'Night Shift', timing: '11:00 PM - 07:00 AM', code: 'NIGHT' },
] as const;

export const ATTENDANCE_STATUS_VARIANTS = {
  PRESENT: 'bg-success-bg text-success-text border-success',
  LATE: 'bg-warning-bg text-warning-text border-warning',
  ABSENT: 'bg-danger-bg text-danger-text border-danger',
  ON_LEAVE: 'bg-info-bg text-info-text border-info',
} as const;

export const ADMIN_STAFF_ATTENDANCE_SKELETON_KPIS = [
  'staff-att-skel-kpi-1',
  'staff-att-skel-kpi-2',
  'staff-att-skel-kpi-3',
  'staff-att-skel-kpi-4',
] as const;

export const ADMIN_STAFF_ATTENDANCE_SKELETON_ROWS = [
  'staff-att-skel-row-1',
  'staff-att-skel-row-2',
  'staff-att-skel-row-3',
  'staff-att-skel-row-4',
  'staff-att-skel-row-5',
] as const;
