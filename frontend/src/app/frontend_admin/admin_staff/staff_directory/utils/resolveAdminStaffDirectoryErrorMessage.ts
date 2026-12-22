// RESPONSIBILITY: Safe localized error sanitizer and conflict detector for admin_staff / staff_directory.
import { ADMIN_STAFF_DIRECTORY_HTTP_STATUS } from '@/app/frontend_admin/admin_staff/staff_directory/constants/admin_staff_directory.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface StaffDirectoryErrorMessages {
  network: string;
  timeout: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|postgres|syntax|stack|traceback|econn|enotfound|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error)/i;

const DEFAULT_MESSAGES: StaffDirectoryErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  generic: 'Unable to complete staff directory request. Please try again.',
};

export function resolveAdminStaffDirectoryErrorMessage(
  error: unknown,
  messages: Partial<StaffDirectoryErrorMessages> = {},
): string {
  const dict: StaffDirectoryErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (error instanceof ApiResponseError) {
    if (
      error.statusCode === ADMIN_STAFF_DIRECTORY_HTTP_STATUS.REQUEST_TIMEOUT ||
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

export function isStaffDirectoryConflictError(error: unknown): boolean {
  if (error instanceof ApiResponseError && error.statusCode === ADMIN_STAFF_DIRECTORY_HTTP_STATUS.CONFLICT) {
    return true;
  }
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  return msg.includes('409') || msg.includes('already exists') || msg.includes('conflict');
}

export function toStaffDirectoryApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string },
  fallbackMessage: string,
): ApiResponseError {
  return new ApiResponseError(res.message || fallbackMessage, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
  });
}

export function toLocalCalendarIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
