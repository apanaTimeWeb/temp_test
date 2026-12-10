// RESPONSIBILITY: Constants and error codes for daily cash settlements.
// FLOW: AdminAccountingDailySettlementCommandController | AdminAccountingDailySettlementQueryController | AdminAccountingSettlementValidationException -> admin-accounting-daily-settlement.constants.ts

export const ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_ACCOUNTING_SETTLEMENT_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_accounting_settlement.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.NOT_FOUND', messageKey: 'errors.admin_accounting_settlement.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.CONFLICT', messageKey: 'errors.admin_accounting_settlement.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_accounting_settlement.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.TRANSACTION_FAILED', messageKey: 'errors.admin_accounting_settlement.transactionFailed' },
} as const;
