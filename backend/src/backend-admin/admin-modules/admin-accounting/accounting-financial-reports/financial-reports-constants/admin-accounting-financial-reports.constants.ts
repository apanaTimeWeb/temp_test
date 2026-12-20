// RESPONSIBILITY: Constants, Rule 50 event names, defaults, and structured error codes for financial reports (Rule 5, Rule 64).
// FLOW: controller | service | exceptions -> admin-accounting-financial-reports.constants.ts

export const ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER = 'ADMIN_FINANCE_REPORT_READ' as const;
export const ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;

export const ADMIN_ACCOUNTING_FINANCIAL_REPORTS_EVENTS = {
  GENERATED: 'ACCOUNTING.FINANCIAL_REPORT.GENERATED',
} as const;

export const ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.admin_accounting_financial_reports.validationFailed',
    defaultMessage: 'Financial report query validation failed.',
  },
  INVALID_DATE_RANGE: {
    error: 'VALIDATION_ERROR',
    errorCode: 'ADMIN.FINANCIAL_REPORT.INVALID_DATE_RANGE',
    messageKey: 'errors.admin_accounting_financial_reports.invalidDateRange',
    defaultMessage: 'startDate must be on or before endDate.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN.FINANCIAL_REPORT.DB_UNAVAILABLE',
    messageKey: 'errors.admin_accounting_financial_reports.databaseUnavailable',
    defaultMessage: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'ADMIN.FINANCIAL_REPORT.TX_FAILED',
    messageKey: 'errors.admin_accounting_financial_reports.transactionFailed',
    defaultMessage: 'Unable to generate financial report. Please try again.',
  },
} as const;

export const ADMIN_ACCOUNTING_FINANCIAL_REPORTS_MESSAGES = {
  GENERATED: 'messages.admin_accounting_financial_reports.generated',
} as const;
