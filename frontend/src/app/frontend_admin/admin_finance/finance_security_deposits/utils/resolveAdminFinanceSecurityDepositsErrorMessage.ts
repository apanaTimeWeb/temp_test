// RESPONSIBILITY: Safe localized error message sanitizer preventing raw internal/stack leaks in UI.

import { ADMIN_FINANCE_SECURITY_DEPOSITS_HTTP_STATUS } from '@/app/frontend_admin/admin_finance/finance_security_deposits/constants/admin_finance_security_deposits.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface FinanceSecurityDepositsErrorMessages {
  network: string;
  timeout: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|typeorm|postgres|pg_|queryfailed|constraint|relation|column|database|detail:|hint:|syntax|stack|traceback|econn|enotfound|connection refused|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error|bad gateway|gateway timeout|service unavailable)/i;

const RAW_BACKEND_CODE_PATTERN = /^[A-Z0-9_.:-]{4,}$/;

const DEFAULT_MESSAGES: FinanceSecurityDepositsErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  generic: 'Unable to settle security deposit. Please try again.',
};

export function resolveAdminFinanceSecurityDepositsErrorMessage(
  error: unknown,
  messages: Partial<FinanceSecurityDepositsErrorMessages> = {},
): string {
  const dict: FinanceSecurityDepositsErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (error instanceof ApiResponseError) {
    if (
      error.statusCode === ADMIN_FINANCE_SECURITY_DEPOSITS_HTTP_STATUS.REQUEST_TIMEOUT ||
      error.statusCode === ADMIN_FINANCE_SECURITY_DEPOSITS_HTTP_STATUS.GATEWAY_TIMEOUT ||
      error.errorCode === 'TIMEOUT'
    ) {
      return dict.timeout;
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return dict.network;
    }
    if (
      typeof error.statusCode === 'number' &&
      error.statusCode >= ADMIN_FINANCE_SECURITY_DEPOSITS_HTTP_STATUS.INTERNAL_SERVER_ERROR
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
