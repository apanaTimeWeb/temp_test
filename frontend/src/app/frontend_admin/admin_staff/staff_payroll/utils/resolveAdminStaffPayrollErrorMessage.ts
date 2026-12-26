// RESPONSIBILITY: Safe localized error sanitizer preventing raw internal/stack leaks in payroll UI.
import { ADMIN_STAFF_PAYROLL_HTTP_STATUS } from '@/app/frontend_admin/admin_staff/staff_payroll/constants/admin_staff_payroll.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface StaffPayrollErrorMessages {
  network: string;
  timeout: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|typeorm|postgres|pg_|queryfailed|constraint|relation|column|database|detail:|hint:|syntax|stack|traceback|econn|enotfound|connection refused|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error|bad gateway|gateway timeout|service unavailable)/i;

const RAW_BACKEND_CODE_PATTERN = /^[A-Z][A-Z0-9_.:-]{2,}$/;

const DEFAULT_MESSAGES: StaffPayrollErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  generic: 'Unable to complete payroll request. Please try again.',
};

export function resolveAdminStaffPayrollErrorMessage(
  error: unknown,
  messages: Partial<StaffPayrollErrorMessages> = {},
): string {
  const dict: StaffPayrollErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return dict.network;
  }

  if (error instanceof ApiResponseError) {
    if (
      error.statusCode === ADMIN_STAFF_PAYROLL_HTTP_STATUS.REQUEST_TIMEOUT ||
      error.statusCode === ADMIN_STAFF_PAYROLL_HTTP_STATUS.GATEWAY_TIMEOUT ||
      error.errorCode === 'TIMEOUT'
    ) {
      return dict.timeout;
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return dict.network;
    }
    if (
      typeof error.statusCode === 'number' &&
      error.statusCode >= ADMIN_STAFF_PAYROLL_HTTP_STATUS.INTERNAL_SERVER_ERROR
    ) {
      return dict.generic;
    }
    const candidate = error.message.trim();
    if (
      candidate.length > 0 &&
      candidate.length <= 180 &&
      !RAW_BACKEND_CODE_PATTERN.test(candidate) &&
      !UNSAFE_MESSAGE_PATTERN.test(candidate)
    ) {
      return candidate;
    }
    return dict.generic;
  }

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('timeout') || lower.includes('aborted')) return dict.timeout;
    if (lower.includes('network') || lower.includes('failed to fetch')) return dict.network;
  }

  return dict.generic;
}

export function toPayrollApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string },
  fallbackMessage: string,
): ApiResponseError {
  return new ApiResponseError(res.message || fallbackMessage, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
  });
}

export function toLocalCalendarIsoMonth(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}
