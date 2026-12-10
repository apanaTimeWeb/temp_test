// RESPONSIBILITY: Constants, events, and error codes for manager daily cash settlements.
// FLOW: ManagerAccountingDailySettlementCommandController | ManagerAccountingDailySettlementQueryController | ManagerAccountingDailySettlementValidationException -> manager-accounting-daily-settlement.constants.ts

export const MANAGER_DAILY_SETTLEMENT_RATE_TIERS = {
  READ: 'MANAGER_ACCOUNTING_READ',
  WRITE: 'MANAGER_ACCOUNTING_WRITE',
} as const;

export const MANAGER_DAILY_SETTLEMENT_EVENTS = {
  SETTLED: 'manager.accounting.daily_settlement.settled',
} as const;

export const MANAGER_DAILY_SETTLEMENT_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_SETTLEMENT_VALIDATION_FAILED',
    messageKey: 'MANAGER.SETTLEMENT.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_SETTLEMENT_NOT_FOUND',
    messageKey: 'MANAGER.SETTLEMENT.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_SETTLEMENT_DB_UNAVAILABLE',
    messageKey: 'MANAGER.SETTLEMENT.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_SETTLEMENT_TX_FAILED',
    messageKey: 'MANAGER.SETTLEMENT.TRANSACTION_FAILED',
  },
} as const;
