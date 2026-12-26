// RESPONSIBILITY: Safe localized error message sanitizer preventing raw internal/stack leaks in UI and toasts.

import { ADMIN_LOCKERS_MATRIX_HTTP_STATUS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/constants/admin_lockers_matrix.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface LockersMatrixErrorMessages {
  network: string;
  timeout: string;
  quotaExceeded: string;
  subscriptionSuspended: string;
  subscriptionExpired: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|typeorm|postgres|pg_|queryfailed|constraint|relation|column|database|detail:|hint:|syntax|stack|traceback|econn|enotfound|connection refused|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error|bad gateway|gateway timeout|service unavailable)/i;

const RAW_BACKEND_CODE_PATTERN = /^[A-Z0-9_.:-]{4,}$/;

const DEFAULT_MESSAGES: LockersMatrixErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  quotaExceeded: 'Your plan locker limit has been reached. Upgrade your plan to add more lockers.',
  subscriptionSuspended: 'Your subscription is suspended. Please contact support to reactivate.',
  subscriptionExpired: 'Your subscription has expired. Please renew your plan before adding lockers.',
  generic: 'Unable to complete this locker request. Please try again.',
};

export function resolveAdminLockersMatrixErrorMessage(
  error: unknown,
  messages: Partial<LockersMatrixErrorMessages> = {},
): string {
  const dict: LockersMatrixErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    quotaExceeded: messages.quotaExceeded ?? DEFAULT_MESSAGES.quotaExceeded,
    subscriptionSuspended: messages.subscriptionSuspended ?? DEFAULT_MESSAGES.subscriptionSuspended,
    subscriptionExpired: messages.subscriptionExpired ?? DEFAULT_MESSAGES.subscriptionExpired,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (error instanceof ApiResponseError) {
    const code = (error.errorCode ?? '').toUpperCase();
    if (code === 'QUOTA.LIMIT.EXCEEDED') return dict.quotaExceeded;
    if (code === 'QUOTA.SUBSCRIPTION.SUSPENDED') return dict.subscriptionSuspended;
    if (code === 'QUOTA.SUBSCRIPTION.EXPIRED') return dict.subscriptionExpired;
    if (
      error.statusCode === ADMIN_LOCKERS_MATRIX_HTTP_STATUS.REQUEST_TIMEOUT ||
      error.statusCode === ADMIN_LOCKERS_MATRIX_HTTP_STATUS.GATEWAY_TIMEOUT ||
      error.errorCode === 'TIMEOUT'
    ) {
      return dict.timeout;
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return dict.network;
    }
    if (
      typeof error.statusCode === 'number' &&
      error.statusCode >= ADMIN_LOCKERS_MATRIX_HTTP_STATUS.INTERNAL_SERVER_ERROR
    ) {
      return dict.generic;
    }
    const candidate = error.message.trim();
    if (
      candidate.length > 0 &&
      candidate.length <= 180 &&
      !UNSAFE_MESSAGE_PATTERN.test(candidate) &&
      !RAW_BACKEND_CODE_PATTERN.test(candidate)
    ) {
      return candidate;
    }
    return dict.generic;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return dict.network;
  }

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('timeout') || lower.includes('aborted')) return dict.timeout;
    if (lower.includes('network') || lower.includes('failed to fetch')) return dict.network;
  }

  return dict.generic;
}
