// RESPONSIBILITY: Safe localized error sanitizer and conflict detector for admin_staff / staff_directory.
import { ADMIN_STAFF_DIRECTORY_HTTP_STATUS } from '@/app/frontend_admin/admin_staff/staff_directory/constants/admin_staff_directory.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface StaffDirectoryErrorMessages {
  network: string;
  timeout: string;
  quotaExceeded: string;
  subscriptionSuspended: string;
  subscriptionExpired: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|typeorm|postgres|relation\s+"|column\s+"|select\s+.+\s+from|insert\s+into|update\s+.+\s+set|delete\s+from|syntax|stack|traceback|econn|enotfound|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error)/i;

const RAW_BACKEND_CODE_PATTERN = /^[A-Z][A-Z0-9_.:-]{3,}$/;

const DEFAULT_MESSAGES: StaffDirectoryErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  quotaExceeded: 'Your plan staff limit has been reached. Upgrade your plan to add more staff.',
  subscriptionSuspended: 'Your subscription is suspended. Please contact support to reactivate.',
  subscriptionExpired: 'Your subscription has expired. Please renew your plan before adding staff.',
  generic: 'Unable to complete staff directory request. Please try again.',
};

export function resolveAdminStaffDirectoryErrorMessage(
  error: unknown,
  messages: Partial<StaffDirectoryErrorMessages> = {},
): string {
  const dict: StaffDirectoryErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    quotaExceeded: messages.quotaExceeded ?? DEFAULT_MESSAGES.quotaExceeded,
    subscriptionSuspended: messages.subscriptionSuspended ?? DEFAULT_MESSAGES.subscriptionSuspended,
    subscriptionExpired: messages.subscriptionExpired ?? DEFAULT_MESSAGES.subscriptionExpired,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return dict.network;
  }

  if (error instanceof ApiResponseError) {
    const code = (error.errorCode ?? '').toUpperCase();
    if (code === 'QUOTA.LIMIT.EXCEEDED') return dict.quotaExceeded;
    if (code === 'QUOTA.SUBSCRIPTION.SUSPENDED') return dict.subscriptionSuspended;
    if (code === 'QUOTA.SUBSCRIPTION.EXPIRED') return dict.subscriptionExpired;
    if (
      error.statusCode === ADMIN_STAFF_DIRECTORY_HTTP_STATUS.REQUEST_TIMEOUT ||
      error.statusCode === ADMIN_STAFF_DIRECTORY_HTTP_STATUS.GATEWAY_TIMEOUT ||
      error.errorCode === 'TIMEOUT'
    ) {
      return dict.timeout;
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return dict.network;
    }
    if (typeof error.statusCode === 'number' && error.statusCode >= ADMIN_STAFF_DIRECTORY_HTTP_STATUS.INTERNAL_SERVER_ERROR) {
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
