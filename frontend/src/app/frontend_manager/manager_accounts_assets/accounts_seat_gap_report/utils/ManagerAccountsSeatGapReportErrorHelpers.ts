// RESPONSIBILITY: Safe domain error classification preserving actionable 4xx backend messages without raw leaks.
import { StatusCodes } from 'http-status-codes';
import {
  MANAGER_SEAT_GAP_ERROR_CODES,
  MANAGER_SEAT_GAP_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

export class SeatGapDomainError extends Error {
  readonly errorCode: string;
  readonly statusCode: number;
  readonly safeDetail?: string;

  constructor(errorCode: string, statusCode = 0, safeDetail?: string) {
    super(safeDetail || errorCode);
    this.name = 'SeatGapDomainError';
    this.errorCode = errorCode;
    this.statusCode = statusCode;
    this.safeDetail = safeDetail;
  }
}

const BACKEND_ERROR_KEY_MAP: Readonly<Record<string, string>> = {
  [MANAGER_SEAT_GAP_ERROR_CODES.UNAUTHORIZED]: 'UNAUTHORIZED',
  [MANAGER_SEAT_GAP_ERROR_CODES.FORBIDDEN]: 'FORBIDDEN',
  [MANAGER_SEAT_GAP_ERROR_CODES.TIMEOUT]: 'TIMEOUT',
  [MANAGER_SEAT_GAP_ERROR_CODES.NETWORK_ERROR]: 'NETWORK_ERROR',
  [MANAGER_SEAT_GAP_ERROR_CODES.INVALID_RESPONSE_SCHEMA]: 'INVALID_RESPONSE',
  [MANAGER_SEAT_GAP_ERROR_CODES.BACKEND_VALIDATION_FAILED]: 'VALIDATION_FAILED',
  [MANAGER_SEAT_GAP_ERROR_CODES.BACKEND_FORBIDDEN]: 'FORBIDDEN',
  [MANAGER_SEAT_GAP_ERROR_CODES.BACKEND_NOT_FOUND]: 'NOT_FOUND',
  [MANAGER_SEAT_GAP_ERROR_CODES.BACKEND_SEAT_OCCUPIED]: 'SEAT_OCCUPIED',
  [MANAGER_SEAT_GAP_ERROR_CODES.BACKEND_CONFLICT]: 'CONFLICT',
  [MANAGER_SEAT_GAP_ERROR_CODES.BACKEND_DB_UNAVAILABLE]: 'DB_UNAVAILABLE',
  [MANAGER_SEAT_GAP_ERROR_CODES.BACKEND_TX_FAILED]: 'GENERIC_BODY',
  [MANAGER_SEAT_GAP_ERROR_CODES.IDEMPOTENCY_MISSING]: 'VALIDATION_FAILED',
  [MANAGER_SEAT_GAP_ERROR_CODES.IDEMPOTENCY_CONFLICT]: 'CONFLICT',
  [MANAGER_SEAT_GAP_ERROR_CODES.IDEMPOTENCY_IN_PROGRESS]: 'CONFLICT',
};

export function resolveSeatGapErrorMessage(error: unknown, tErrors: (key: string) => string): string {
  if (error instanceof SeatGapDomainError) {
    const mapped = BACKEND_ERROR_KEY_MAP[error.errorCode];
    const fallback = mapped
      ? tErrors(mapped)
      : error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.UNAUTHORIZED
        ? tErrors('UNAUTHORIZED')
        : error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.FORBIDDEN
          ? tErrors('FORBIDDEN')
          : error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.BAD_REQUEST
            ? tErrors('VALIDATION_FAILED')
            : error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.NOT_FOUND
              ? tErrors('NOT_FOUND')
              : error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.CONFLICT
                ? tErrors('CONFLICT')
                : error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.SERVICE_UNAVAILABLE
                  ? tErrors('DB_UNAVAILABLE')
                  : tErrors('GENERIC_BODY');
    if (
      error.errorCode === MANAGER_SEAT_GAP_ERROR_CODES.TIMEOUT ||
      error.errorCode === MANAGER_SEAT_GAP_ERROR_CODES.NETWORK_ERROR ||
      error.errorCode === MANAGER_SEAT_GAP_ERROR_CODES.INVALID_RESPONSE_SCHEMA ||
      error.errorCode === MANAGER_SEAT_GAP_ERROR_CODES.BACKEND_DB_UNAVAILABLE ||
      error.errorCode === MANAGER_SEAT_GAP_ERROR_CODES.BACKEND_TX_FAILED ||
      error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.UNAUTHORIZED
    ) {
      return fallback;
    }
    if (
      error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.BAD_REQUEST ||
      error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.FORBIDDEN ||
      error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.NOT_FOUND ||
      error.statusCode === MANAGER_SEAT_GAP_HTTP_STATUS.CONFLICT ||
      error.statusCode === StatusCodes.UNPROCESSABLE_ENTITY
    ) {
      return resolveSafeApiErrorMessage(error.safeDetail, error.statusCode, fallback);
    }
    return fallback;
  }
  return tErrors('GENERIC_BODY');
}
