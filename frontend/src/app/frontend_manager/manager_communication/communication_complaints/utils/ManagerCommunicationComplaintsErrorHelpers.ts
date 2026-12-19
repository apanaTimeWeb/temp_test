// RESPONSIBILITY: Map HTTP status codes to safe localized complaint error keys (never exposing raw backend text).

import { MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import type { ManagerCommunicationComplaintsErrorKey } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';

export class ComplaintsRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;

  constructor(statusCode: number, errorCode: string) {
    super(errorCode);
    this.name = 'ComplaintsRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export function resolveComplaintsErrorKey(
  statusCode?: number,
  fallback: ManagerCommunicationComplaintsErrorKey = 'LOAD_FAILED',
): ManagerCommunicationComplaintsErrorKey {
  if (statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.FORBIDDEN) return 'FORBIDDEN';
  if (statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.NOT_FOUND) return 'NOT_FOUND';
  if (statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.CONFLICT) return 'CONFLICT';
  if (statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (
    typeof statusCode === 'number' &&
    statusCode >= MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return 'SERVER_ERROR';
  }
  return fallback;
}
