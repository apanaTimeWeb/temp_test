// RESPONSIBILITY: Safe domain error classification and localized fallback resolution without raw leaks.
import { StatusCodes } from 'http-status-codes';
import {
  MANAGER_MAINTENANCE_ERROR_CODES,
  MANAGER_MAINTENANCE_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';

export class MaintenanceDomainError extends Error {
  readonly errorCode: string;
  readonly statusCode: number;
  readonly safeDetail?: string;

  constructor(errorCode: string, statusCode = 0, safeDetail?: string) {
    super(errorCode);
    this.name = 'MaintenanceDomainError';
    this.errorCode = errorCode;
    this.statusCode = statusCode;
    this.safeDetail = safeDetail;
  }
}

const BACKEND_ERROR_KEY_MAP: Readonly<Record<string, string>> = {
  [MANAGER_MAINTENANCE_ERROR_CODES.UNAUTHORIZED]: 'UNAUTHORIZED',
  [MANAGER_MAINTENANCE_ERROR_CODES.FORBIDDEN]: 'FORBIDDEN',
  [MANAGER_MAINTENANCE_ERROR_CODES.TIMEOUT]: 'TIMEOUT',
  [MANAGER_MAINTENANCE_ERROR_CODES.NETWORK_ERROR]: 'NETWORK_ERROR',
  [MANAGER_MAINTENANCE_ERROR_CODES.INVALID_RESPONSE_SCHEMA]: 'INVALID_RESPONSE',
  [MANAGER_MAINTENANCE_ERROR_CODES.BACKEND_VALIDATION_FAILED]: 'VALIDATION_FAILED',
  [MANAGER_MAINTENANCE_ERROR_CODES.BACKEND_FORBIDDEN]: 'FORBIDDEN',
  [MANAGER_MAINTENANCE_ERROR_CODES.BACKEND_NOT_FOUND]: 'NOT_FOUND',
  [MANAGER_MAINTENANCE_ERROR_CODES.BACKEND_ALREADY_COMPLETED]: 'ALREADY_COMPLETED',
  [MANAGER_MAINTENANCE_ERROR_CODES.BACKEND_ASSET_TERMINAL]: 'ASSET_TERMINAL',
  [MANAGER_MAINTENANCE_ERROR_CODES.BACKEND_CONFLICT]: 'CONFLICT',
  [MANAGER_MAINTENANCE_ERROR_CODES.BACKEND_DB_UNAVAILABLE]: 'DB_UNAVAILABLE',
  [MANAGER_MAINTENANCE_ERROR_CODES.BACKEND_TX_FAILED]: 'GENERIC_BODY',
  [MANAGER_MAINTENANCE_ERROR_CODES.IDEMPOTENCY_MISSING]: 'VALIDATION_FAILED',
  [MANAGER_MAINTENANCE_ERROR_CODES.IDEMPOTENCY_CONFLICT]: 'CONFLICT',
  [MANAGER_MAINTENANCE_ERROR_CODES.IDEMPOTENCY_IN_PROGRESS]: 'CONFLICT',
};

export function resolveMaintenanceErrorMessage(error: unknown, tErrors: (key: string) => string): string {
  if (error instanceof MaintenanceDomainError) {
    if (
      error.safeDetail &&
      (error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.BAD_REQUEST ||
        error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.CONFLICT ||
        error.statusCode === StatusCodes.UNPROCESSABLE_ENTITY)
    ) {
      return error.safeDetail;
    }
    const mapped = BACKEND_ERROR_KEY_MAP[error.errorCode];
    if (mapped) return tErrors(mapped);
    if (error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.UNAUTHORIZED) return tErrors('UNAUTHORIZED');
    if (error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.FORBIDDEN) return tErrors('FORBIDDEN');
    if (error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.BAD_REQUEST) return tErrors('VALIDATION_FAILED');
    if (error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.NOT_FOUND) return tErrors('NOT_FOUND');
    if (error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.CONFLICT) return tErrors('CONFLICT');
    if (error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.SERVICE_UNAVAILABLE) return tErrors('DB_UNAVAILABLE');
  }
  return tErrors('GENERIC_BODY');
}
