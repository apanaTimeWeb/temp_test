import { StatusCodes } from 'http-status-codes';

// RESPONSIBILITY: Module-local constants, status options, HTTP status codes, and skeleton slots for admin_seats_management.

export const ADMIN_SEATS_MANAGEMENT_HTTP_STATUS = {
  OK: StatusCodes.OK,
  CREATED: StatusCodes.CREATED,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  CONFLICT: StatusCodes.CONFLICT,
  UNPROCESSABLE_ENTITY: StatusCodes.UNPROCESSABLE_ENTITY,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_SEATS_MANAGEMENT_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_SEATS_MANAGEMENT_SKELETON_ROWS = [
  'row-1',
  'row-2',
  'row-3',
  'row-4',
  'row-5',
  'row-6',
] as const;

export const ADMIN_SEATS_SEAT_STATUS_BADGE_CLASS = {
  Working: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-success-text bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text',
  Maintenance: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-warning-text bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning-text',
  Broken: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-danger-text bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger-text',
} as const;

export type AdminSeatsSeatStatus =
  keyof typeof ADMIN_SEATS_SEAT_STATUS_BADGE_CLASS;

/** Canonical status options used by form controls and filters; labels resolve through the feature locale catalog. */
export const ADMIN_SEATS_MANAGEMENT_STATUS_OPTIONS = [
  { value: 'Working', labelKey: 'working' },
  { value: 'Maintenance', labelKey: 'statusMaintenance' },
  { value: 'Broken', labelKey: 'broken' },
] as const;
