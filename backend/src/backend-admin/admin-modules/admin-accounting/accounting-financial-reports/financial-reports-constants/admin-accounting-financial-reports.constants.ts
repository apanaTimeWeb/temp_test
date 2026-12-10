// RESPONSIBILITY: Constants, events, and error codes for financial reports.
// FLOW: AdminAccountingFinancialReportsQueryController | AdminAccountingFinancialReportsValidationException -> admin-accounting-financial-reports.constants.ts

export const ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER = 'ADMIN_FINANCE_REPORT_READ' as const;

export const ADMIN_ACCOUNTING_FINANCIAL_REPORTS_EVENTS = {
  GENERATED: 'admin.accounting.financial_report.generated',
} as const;

export const ADMIN_ACCOUNTING_FINANCIAL_REPORTS_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_FINANCIAL_REPORT_VALIDATION_FAILED', messageKey: 'ADMIN.FINANCIAL_REPORT.VALIDATION_FAILED' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_FINANCIAL_REPORT_DB_UNAVAILABLE', messageKey: 'ADMIN.FINANCIAL_REPORT.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_FINANCIAL_REPORT_TX_FAILED', messageKey: 'ADMIN.FINANCIAL_REPORT.TRANSACTION_FAILED' },
} as const;
