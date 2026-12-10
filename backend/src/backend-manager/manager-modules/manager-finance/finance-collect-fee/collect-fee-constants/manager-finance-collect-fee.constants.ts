// RESPONSIBILITY: Constants, payment modes, and error codes for manager fee collection.
// FLOW: ManagerCollectFeeLookupQueryDto | ManagerFinanceCollectFeeCommandController | ManagerFinanceCollectFeeQueryController | ManagerFinanceCollectFeeService | +1 more -> manager-finance-collect-fee.constants.ts

export const MANAGER_COLLECT_FEE_RATE_TIERS = {
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
} as const;

export const MANAGER_COLLECT_FEE_PAYMENT_MODES = ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CHEQUE'] as const;

export const MANAGER_COLLECT_FEE_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_COLLECT_FEE_VALIDATION_FAILED',
    messageKey: 'MANAGER.COLLECT_FEE.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_COLLECT_FEE_NOT_FOUND',
    messageKey: 'MANAGER.COLLECT_FEE.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_COLLECT_FEE_DB_UNAVAILABLE',
    messageKey: 'MANAGER.COLLECT_FEE.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_COLLECT_FEE_TX_FAILED',
    messageKey: 'MANAGER.COLLECT_FEE.TRANSACTION_FAILED',
  },
} as const;
