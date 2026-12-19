// RESPONSIBILITY: Safe localized error message sanitizer preventing raw internal/stack leaks in UI.

import { ADMIN_SHIFTS_GAP_HTTP_STATUS } from '@/app/frontend_admin/admin_shifts/shifts_gap/constants/admin_shifts_gap.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface ShiftsGapErrorMessages {
  network: string;
  timeout: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|postgres|syntax|stack|traceback|econn|enotfound|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error)/i;

const DEFAULT_MESSAGES: ShiftsGapErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  generic: 'Unable to load shift gap analytics. Please try again.',
};

export function resolveAdminShiftsGapErrorMessage(
  error: unknown,
  messages: Partial<ShiftsGapErrorMessages> = {},
): string {
  const dict: ShiftsGapErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (error instanceof ApiResponseError) {
    if (error.statusCode === ADMIN_SHIFTS_GAP_HTTP_STATUS.REQUEST_TIMEOUT || error.errorCode === 'TIMEOUT') {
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

export function toShiftsGapApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string },
  fallbackMessage: string,
): ApiResponseError {
  return new ApiResponseError(res.message || fallbackMessage, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
  });
}
