// RESPONSIBILITY: Map HTTP status codes to safe localized complaint error keys (never exposing raw backend text).

import { MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import type { ManagerCommunicationComplaintsErrorKey } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';

export class ComplaintsRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly safeDetail?: string;

  constructor(statusCode: number, errorCode: string, safeDetail?: string) {
    super(errorCode);
    this.name = 'ComplaintsRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.safeDetail = safeDetail;
  }
}

export function resolveComplaintsErrorKey(
  statusCode?: number,
  fallback: ManagerCommunicationComplaintsErrorKey = 'LOAD_FAILED',
  errorCode?: string,
): ManagerCommunicationComplaintsErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.UNAUTHORIZED || code === 'UNAUTHORIZED') {
    return 'UNAUTHORIZED';
  }
  if (
    statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.FORBIDDEN ||
    code === 'FORBIDDEN' ||
    code === 'COMMUNICATION.COMPLAINT.FORBIDDEN'
  ) {
    return 'FORBIDDEN';
  }
  if (
    statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.NOT_FOUND ||
    code === 'NOT_FOUND' ||
    code === 'COMMUNICATION.COMPLAINT.NOT_FOUND'
  ) {
    return 'NOT_FOUND';
  }
  if (
    statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.CONFLICT ||
    code === 'CONFLICT' ||
    code === 'COMMUNICATION.COMPLAINT.CONFLICT' ||
    code === 'IDEMPOTENCY.KEY_CONFLICT' ||
    code === 'IDEMPOTENCY.REQUEST_IN_PROGRESS'
  ) {
    return 'CONFLICT';
  }
  if (statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.TOO_MANY_REQUESTS || code === 'RATE_LIMITED') {
    return 'RATE_LIMITED';
  }
  if (
    code === 'COMMUNICATION.COMPLAINT.DATABASE_UNAVAILABLE' ||
    code === 'COMMUNICATION.COMPLAINT.TRANSACTION_FAILED' ||
    (typeof statusCode === 'number' && statusCode >= MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR)
  ) {
    return 'SERVER_ERROR';
  }
  if (
    statusCode === MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.BAD_REQUEST ||
    code === 'COMMUNICATION.COMPLAINT.VALIDATION_FAILED' ||
    code === 'IDEMPOTENCY.KEY_REQUIRED' ||
    code === 'INVALID_RESPONSE_SCHEMA'
  ) {
    return fallback;
  }
  return fallback;
}
