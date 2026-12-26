// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_accounting / accounts_financial_reports.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_SKELETON_KPIS = [
  'fin-report-skel-kpi-1',
  'fin-report-skel-kpi-2',
  'fin-report-skel-kpi-3',
] as const;

export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_SKELETON_ROWS = [
  'fin-report-skel-row-1',
  'fin-report-skel-row-2',
  'fin-report-skel-row-3',
  'fin-report-skel-row-4',
] as const;
