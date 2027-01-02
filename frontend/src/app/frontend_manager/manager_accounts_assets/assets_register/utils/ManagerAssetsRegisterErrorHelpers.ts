// RESPONSIBILITY: Safe error mapping preserving actionable 4xx backend messages while blocking 5xx/SQL/stack/raw JS leaks.
// DATA FLOW: ApiFailure / thrown error -> safe 4xx sanitizer or localized error-code key fallback.

import { MANAGER_ASSETS_REGISTER_HTTP_STATUS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

export type AssetRegisterErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INVALID_RESPONSE'
  | 'TIMEOUT'
  | 'NETWORK'
  | 'SERVER'
  | 'GENERIC_BODY';

export interface AssetRegisterStructuredError {
  statusCode?: number;
  errorCode?: string;
}

export function resolveAssetRegisterErrorKey(error: unknown): AssetRegisterErrorKey {
  if (!error || typeof error !== 'object') return 'GENERIC_BODY';
  const e = error as AssetRegisterStructuredError;
  const code = (e.errorCode ?? '').toUpperCase();
  const status = e.statusCode;

  if (status === MANAGER_ASSETS_REGISTER_HTTP_STATUS.UNAUTHORIZED || code === 'UNAUTHORIZED') {
    return 'UNAUTHORIZED';
  }
  if (
    status === MANAGER_ASSETS_REGISTER_HTTP_STATUS.FORBIDDEN ||
    code === 'FORBIDDEN' ||
    code === 'ASSETS.REGISTER.FORBIDDEN'
  ) {
    return 'FORBIDDEN';
  }
  if (
    status === MANAGER_ASSETS_REGISTER_HTTP_STATUS.NOT_FOUND ||
    code === 'NOT_FOUND' ||
    code === 'ASSETS.REGISTER.NOT_FOUND'
  ) {
    return 'NOT_FOUND';
  }
  if (
    status === MANAGER_ASSETS_REGISTER_HTTP_STATUS.CONFLICT ||
    code === 'CONFLICT' ||
    code === 'ASSETS.REGISTER.CONFLICT' ||
    code === 'IDEMPOTENCY.KEY_CONFLICT' ||
    code === 'IDEMPOTENCY.REQUEST_IN_PROGRESS'
  ) {
    return 'CONFLICT';
  }
  if (
    status === MANAGER_ASSETS_REGISTER_HTTP_STATUS.BAD_REQUEST ||
    status === MANAGER_ASSETS_REGISTER_HTTP_STATUS.UNPROCESSABLE_ENTITY ||
    code === 'VALIDATION_ERROR' ||
    code === 'ASSETS.REGISTER.VALIDATION_FAILED' ||
    code === 'IDEMPOTENCY.KEY_REQUIRED'
  ) {
    return 'VALIDATION';
  }
  if (status === MANAGER_ASSETS_REGISTER_HTTP_STATUS.TOO_MANY_REQUESTS || code === 'RATE_LIMITED') {
    return 'RATE_LIMITED';
  }
  if (code === 'INVALID_RESPONSE_SCHEMA') return 'INVALID_RESPONSE';
  if (status === MANAGER_ASSETS_REGISTER_HTTP_STATUS.GATEWAY_TIMEOUT || code === 'TIMEOUT') {
    return 'TIMEOUT';
  }
  if (
    status === MANAGER_ASSETS_REGISTER_HTTP_STATUS.SERVICE_UNAVAILABLE ||
    code === 'NETWORK_ERROR' ||
    code === 'ASSETS.REGISTER.DATABASE_UNAVAILABLE'
  ) {
    return 'NETWORK';
  }
  if (
    code === 'ASSETS.REGISTER.TRANSACTION_FAILED' ||
    (typeof status === 'number' && status >= MANAGER_ASSETS_REGISTER_HTTP_STATUS.INTERNAL_SERVER_ERROR)
  ) {
    return 'SERVER';
  }
  return 'GENERIC_BODY';
}

export function resolveAssetRegisterErrorMessage(
  error: unknown,
  tErrors: (key: AssetRegisterErrorKey) => string,
): string {
  const fallback = tErrors(resolveAssetRegisterErrorKey(error));
  if (!error || typeof error !== 'object') return fallback;
  const e = error as { message?: unknown; statusCode?: number; errorCode?: string };
  if (
    e.errorCode === 'INVALID_RESPONSE_SCHEMA' ||
    e.errorCode === 'NETWORK_ERROR' ||
    e.errorCode === 'TIMEOUT' ||
    e.errorCode === 'ASSETS.REGISTER.DATABASE_UNAVAILABLE' ||
    e.errorCode === 'ASSETS.REGISTER.TRANSACTION_FAILED'
  ) {
    return fallback;
  }
  if (
    typeof e.statusCode !== 'number' ||
    e.statusCode < MANAGER_ASSETS_REGISTER_HTTP_STATUS.BAD_REQUEST ||
    e.statusCode >= MANAGER_ASSETS_REGISTER_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return fallback;
  }
  return resolveSafeApiErrorMessage(e.message, e.statusCode, fallback);
}
