// RESPONSIBILITY: Safe domain error classification and localized fallback resolution without raw stack/message leaks.
import {
  MANAGER_EXPENSES_ERROR_CODES,
  MANAGER_EXPENSES_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

export class ExpensesDomainError extends Error {
  readonly errorCode: string;
  readonly statusCode: number;
  readonly safeDetail?: string;

  constructor(errorCode: string, statusCode = 0, safeDetail?: string) {
    super(safeDetail || errorCode);
    this.name = 'ExpensesDomainError';
    this.errorCode = errorCode;
    this.statusCode = statusCode;
    this.safeDetail = safeDetail;
  }
}

export type ExpensesErrorTranslator = (key: string) => string;

const BACKEND_ERROR_CODE_KEYS: Readonly<Record<string, string>> = {
  'ACCOUNTING.EXPENSE.VALIDATION_FAILED': 'VALIDATION_FAILED',
  'ACCOUNTING.EXPENSE.FORBIDDEN': 'FORBIDDEN',
  'ACCOUNTING.EXPENSE.NOT_FOUND': 'NOT_FOUND',
  'ACCOUNTING.EXPENSE.CONFLICT': 'CONFLICT',
  'ACCOUNTING.EXPENSE.DB_UNAVAILABLE': 'DB_UNAVAILABLE',
  'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH': 'CONFLICT',
  'IDEMPOTENCY.REQUEST.IN_PROGRESS': 'CONFLICT',
};

export function resolveExpensesErrorMessage(
  error: unknown,
  tErrors: ExpensesErrorTranslator,
): string {
  if (error instanceof ExpensesDomainError) {
    if (
      error.statusCode === MANAGER_EXPENSES_HTTP_STATUS.UNAUTHORIZED ||
      error.errorCode === MANAGER_EXPENSES_ERROR_CODES.UNAUTHORIZED
    ) {
      return tErrors('UNAUTHORIZED');
    }
    if (
      error.statusCode === MANAGER_EXPENSES_HTTP_STATUS.FORBIDDEN ||
      error.errorCode === MANAGER_EXPENSES_ERROR_CODES.FORBIDDEN
    ) {
      return resolveSafeApiErrorMessage(error.safeDetail, error.statusCode, tErrors('FORBIDDEN'));
    }
    if (error.errorCode === MANAGER_EXPENSES_ERROR_CODES.TIMEOUT) {
      return tErrors('TIMEOUT');
    }
    if (error.errorCode === MANAGER_EXPENSES_ERROR_CODES.NETWORK_ERROR) {
      return tErrors('NETWORK_ERROR');
    }
    if (error.errorCode === MANAGER_EXPENSES_ERROR_CODES.INVALID_RESPONSE_SCHEMA) {
      return tErrors('INVALID_RESPONSE');
    }
    const mapped = BACKEND_ERROR_CODE_KEYS[error.errorCode];
    const fallback = mapped ? tErrors(mapped) : tErrors('GENERIC_BODY');
    return resolveSafeApiErrorMessage(error.safeDetail, error.statusCode, fallback);
  }
  return tErrors('GENERIC_BODY');
}
