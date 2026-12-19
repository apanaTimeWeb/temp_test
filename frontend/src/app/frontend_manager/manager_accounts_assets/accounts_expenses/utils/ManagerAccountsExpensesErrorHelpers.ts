// RESPONSIBILITY: Safe domain error classification and localized fallback resolution without raw stack/message leaks.
import {
  MANAGER_EXPENSES_ERROR_CODES,
  MANAGER_EXPENSES_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';

export class ExpensesDomainError extends Error {
  readonly errorCode: string;
  readonly statusCode: number;

  constructor(errorCode: string, statusCode = 0) {
    super(errorCode);
    this.name = 'ExpensesDomainError';
    this.errorCode = errorCode;
    this.statusCode = statusCode;
  }
}

export type ExpensesErrorTranslator = (key: string) => string;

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
      return tErrors('FORBIDDEN');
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
  }
  return tErrors('GENERIC_BODY');
}
