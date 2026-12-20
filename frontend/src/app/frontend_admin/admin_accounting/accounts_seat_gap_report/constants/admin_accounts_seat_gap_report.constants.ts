// RESPONSIBILITY: Filter option, HTTP status, and structural skeleton constants owned by admin_accounting / accounts_seat_gap_report.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS = ['all', 'Morning', 'Afternoon', 'Night', '24-Hour'] as const;
export const ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS = ['all', 'vacant', 'maintenance'] as const;

export const ADMIN_ACCOUNTS_SEAT_GAP_REPORT_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_ACCOUNTS_SEAT_GAP_REPORT_SKELETON_KPIS = [
  'seat-gap-skel-kpi-1',
  'seat-gap-skel-kpi-2',
  'seat-gap-skel-kpi-3',
  'seat-gap-skel-kpi-4',
] as const;

export const ADMIN_ACCOUNTS_SEAT_GAP_REPORT_SKELETON_ROWS = [
  'seat-gap-skel-row-1',
  'seat-gap-skel-row-2',
  'seat-gap-skel-row-3',
  'seat-gap-skel-row-4',
  'seat-gap-skel-row-5',
] as const;
