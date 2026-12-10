// RESPONSIBILITY: Typed exceptions for financial reports.
// FLOW: AdminAccountingFinancialReportsService -> AdminAccountingFinancialReportsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-constants/admin-accounting-financial-reports.constants.js';

export class AdminAccountingFinancialReportsValidationException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminAccountingFinancialReportsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminAccountingFinancialReportsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
