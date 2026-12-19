// RESPONSIBILITY: Safe localized error message sanitizer preventing raw internal/stack leaks in UI.

import { ADMIN_COMMUNICATION_COMPLAINTS_HTTP_STATUS } from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface CommunicationComplaintsErrorMessages {
  network: string;
  timeout: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|postgres|syntax|stack|traceback|econn|enotfound|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error)/i;

const DEFAULT_MESSAGES: CommunicationComplaintsErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  generic: 'Unable to complete complaint request. Please try again.',
};

export function resolveAdminCommunicationComplaintsErrorMessage(
  error: unknown,
  messages: Partial<CommunicationComplaintsErrorMessages> = {},
): string {
  const dict: CommunicationComplaintsErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (error instanceof ApiResponseError) {
    if (
      error.statusCode === ADMIN_COMMUNICATION_COMPLAINTS_HTTP_STATUS.REQUEST_TIMEOUT ||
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
