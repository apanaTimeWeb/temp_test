// RESPONSIBILITY: Safe localized error message sanitizer preventing raw internal/stack leaks in UI and toasts.

import { ADMIN_SHIFTS_MANAGEMENT_HTTP_STATUS } from '@/app/frontend_admin/admin_shifts/shifts_management/constants/admin_shifts_management.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface ShiftsManagementErrorMessages {
  network: string;
  timeout: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|postgres|syntax|stack|traceback|econn|enotfound|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error)/i;

const DEFAULT_MESSAGES: ShiftsManagementErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  generic: 'Unable to complete this shift request. Please try again.',
};

export function resolveAdminShiftsManagementErrorMessage(
  error: unknown,
  messages: Partial<ShiftsManagementErrorMessages> = {},
): string {
  const dict: ShiftsManagementErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (error instanceof ApiResponseError) {
    if (error.statusCode === ADMIN_SHIFTS_MANAGEMENT_HTTP_STATUS.REQUEST_TIMEOUT || error.errorCode === 'TIMEOUT') {
      return dict.timeout;
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return dict.network;
    }
    const candidate = error.message.trim();
    if (
      candidate.length > 0 &&
      candidate.length <= 180 &&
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

export function toShiftsApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string },
  fallbackMessage: string,
): ApiResponseError {
  return new ApiResponseError(res.message || fallbackMessage, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
  });
}
