// RESPONSIBILITY: Safe localized error message sanitizer preventing raw internal/stack leaks in UI and toasts.

import { ADMIN_SEATS_MANAGEMENT_HTTP_STATUS } from '@/app/frontend_admin/admin_seats/seats_management/constants/AdminSeatsManagementConstants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface SeatsManagementErrorMessages {
  network: string;
  timeout: string;
  quotaExceeded: string;
  subscriptionSuspended: string;
  subscriptionExpired: string;
  generic: string;
}

const RAW_BACKEND_CODE_PATTERN = /^[A-Z0-9_.:-]{4,}$/;
const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|typeorm|postgres|column\s+"|relation\s+"|syntax|stack|traceback|econn|enotfound|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error|select\s+.+\s+from|insert\s+into|update\s+.+\s+set|delete\s+from)/i;

const DEFAULT_MESSAGES: SeatsManagementErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  quotaExceeded: 'Your plan seat limit has been reached. Upgrade your plan to add more seats.',
  subscriptionSuspended: 'Your subscription is suspended. Please contact support to reactivate.',
  subscriptionExpired: 'Your subscription has expired. Please renew your plan before adding seats.',
  generic: 'Unable to complete this seat request. Please try again.',
};

export function resolveAdminSeatsManagementErrorMessage(
  error: unknown,
  messages: Partial<SeatsManagementErrorMessages> = {},
): string {
  const dict: SeatsManagementErrorMessages = {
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
    if (error.statusCode === ADMIN_SEATS_MANAGEMENT_HTTP_STATUS.REQUEST_TIMEOUT || error.errorCode === 'TIMEOUT') {
      return dict.timeout;
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return dict.network;
    }
    if (Array.isArray(error.validationErrors) && error.validationErrors.length > 0) {
      const firstErr = error.validationErrors[0];
      const fieldMsg = typeof firstErr?.message === 'string' ? firstErr.message.trim() : '';
      if (
        fieldMsg.length > 0 &&
        fieldMsg.length <= 180 &&
        !UNSAFE_MESSAGE_PATTERN.test(fieldMsg) &&
        !RAW_BACKEND_CODE_PATTERN.test(fieldMsg)
      ) {
        return firstErr.field ? `${firstErr.field}: ${fieldMsg}` : fieldMsg;
      }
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

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('timeout') || lower.includes('aborted')) return dict.timeout;
    if (lower.includes('network') || lower.includes('failed to fetch')) return dict.network;
  }

  return dict.generic;
}
