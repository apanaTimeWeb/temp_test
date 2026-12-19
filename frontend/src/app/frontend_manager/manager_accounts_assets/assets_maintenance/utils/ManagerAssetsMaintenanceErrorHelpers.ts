// RESPONSIBILITY: Safe domain error classification and localized fallback resolution without raw leaks.
import {
  MANAGER_MAINTENANCE_ERROR_CODES,
  MANAGER_MAINTENANCE_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';

export class MaintenanceDomainError extends Error {
  readonly errorCode: string;
  readonly statusCode: number;

  constructor(errorCode: string, statusCode = 0) {
    super(errorCode);
    this.name = 'MaintenanceDomainError';
    this.errorCode = errorCode;
    this.statusCode = statusCode;
  }
}

export function resolveMaintenanceErrorMessage(error: unknown, tErrors: (key: string) => string): string {
  if (error instanceof MaintenanceDomainError) {
    if (error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.UNAUTHORIZED || error.errorCode === MANAGER_MAINTENANCE_ERROR_CODES.UNAUTHORIZED) {
      return tErrors('UNAUTHORIZED');
    }
    if (error.statusCode === MANAGER_MAINTENANCE_HTTP_STATUS.FORBIDDEN || error.errorCode === MANAGER_MAINTENANCE_ERROR_CODES.FORBIDDEN) {
      return tErrors('FORBIDDEN');
    }
    if (error.errorCode === MANAGER_MAINTENANCE_ERROR_CODES.TIMEOUT) return tErrors('TIMEOUT');
    if (error.errorCode === MANAGER_MAINTENANCE_ERROR_CODES.NETWORK_ERROR) return tErrors('NETWORK_ERROR');
    if (error.errorCode === MANAGER_MAINTENANCE_ERROR_CODES.INVALID_RESPONSE_SCHEMA) return tErrors('INVALID_RESPONSE');
  }
  return tErrors('GENERIC_BODY');
}
