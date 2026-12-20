// RESPONSIBILITY: Safe localized error sanitizer preventing raw internal/stack leaks in payroll UI.
import { ADMIN_STAFF_PAYROLL_HTTP_STATUS } from '@/app/frontend_admin/admin_staff/staff_payroll/constants/admin_staff_payroll.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface StaffPayrollErrorMessages {
  network: string;
  timeout: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|postgres|syntax|stack|traceback|econn|enotfound|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error)/i;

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

  if (error instanceof ApiResponseError) {
    if (
      error.statusCode === ADMIN_STAFF_PAYROLL_HTTP_STATUS.REQUEST_TIMEOUT ||
      error.errorCode === 'TIMEOUT'
    ) {
      return dict.timeout;
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return dict.network;
    }
    const candidate = error.message.trim();
    if (candidate.length > 0 && candidate.length <= 180 && !UNSAFE_MESSAGE_PATTERN.test(candidate)) {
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
