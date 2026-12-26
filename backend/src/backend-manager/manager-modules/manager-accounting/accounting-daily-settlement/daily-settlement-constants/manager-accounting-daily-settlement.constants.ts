// RESPONSIBILITY: Constants, enums, rate tiers, canonical events, and error codes for manager daily cash settlements (Rules 5, 50, 64, 95).
// FLOW: accounting-daily-settlement controllers | services | repositories | exceptions | dto -> manager-accounting-daily-settlement.constants.ts

export enum ManagerDailySettlementStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  DISCREPANCY_FLAGGED = 'DISCREPANCY_FLAGGED',
}

export const MANAGER_DAILY_SETTLEMENT_STATUS_FILTER_VALUES = [
  'PENDING_APPROVAL',
  'APPROVED',
  'DISCREPANCY_FLAGGED',
  // Legacy frontend filter aliases mapped safely to live PG enum values (Rule 67 backward compat)
  'PENDING',
  'SUBMITTED',
  'SETTLED',
  'VARIANCE',
] as const;

export type ManagerDailySettlementStatusFilter = (typeof MANAGER_DAILY_SETTLEMENT_STATUS_FILTER_VALUES)[number];

export const MANAGER_DAILY_SETTLEMENT_STATUS_ALIAS_MAP: Readonly<Record<ManagerDailySettlementStatusFilter, readonly ManagerDailySettlementStatus[]>> = {
  PENDING_APPROVAL: [ManagerDailySettlementStatus.PENDING_APPROVAL],
  APPROVED: [ManagerDailySettlementStatus.APPROVED],
  DISCREPANCY_FLAGGED: [ManagerDailySettlementStatus.DISCREPANCY_FLAGGED],
  PENDING: [ManagerDailySettlementStatus.PENDING_APPROVAL],
  SUBMITTED: [ManagerDailySettlementStatus.PENDING_APPROVAL],
  SETTLED: [ManagerDailySettlementStatus.APPROVED],
  VARIANCE: [ManagerDailySettlementStatus.DISCREPANCY_FLAGGED],
};

export const MANAGER_DAILY_SETTLEMENT_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_DAILY_SETTLEMENT_DEFAULT_CURRENCY = 'INR';
export const MANAGER_DAILY_SETTLEMENT_ALLOWED_SHIFTS = [
  'MORNING',
  'AFTERNOON',
  'EVENING',
  'NIGHT',
  'FULL DAY',
] as const;
export const MANAGER_DAILY_SETTLEMENT_MAX_EXPORT_ROWS = 1000;
export const MANAGER_DAILY_SETTLEMENT_EXPORT_PAGE_SIZE = 100;
export const MANAGER_DAILY_SETTLEMENT_OUTBOX_SCHEMA_VERSION = 1;
export const MANAGER_DAILY_SETTLEMENT_MAX_SHIFT_LENGTH = 80;
export const MANAGER_DAILY_SETTLEMENT_MAX_BANK_REF_LENGTH = 120;
export const MANAGER_DAILY_SETTLEMENT_MAX_SAFE_MINOR = Number.MAX_SAFE_INTEGER;

export const MANAGER_DAILY_SETTLEMENT_RATE_TIERS = {
  READ: 'MANAGER_ACCOUNTING_READ',
  WRITE: 'MANAGER_ACCOUNTING_WRITE',
  EXPORT: 'MANAGER_ACCOUNTING_EXPORT',
} as const;

/** Registered canonical Rule 50 events matching src/core/event-registry.constants.ts. */
export const MANAGER_DAILY_SETTLEMENT_EVENTS = {
  CREATED: 'ACCOUNTING.DAILY_SETTLEMENT.CREATED',
  DISCREPANCY_FLAGGED: 'ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED',
} as const;

export const MANAGER_DAILY_SETTLEMENT_MESSAGES = {
  LISTED: 'messages.manager_accounting_daily_settlement.listed',
  KPIS_LOADED: 'messages.manager_accounting_daily_settlement.kpisLoaded',
  EXPORTED: 'messages.manager_accounting_daily_settlement.exported',
  SETTLED: 'messages.manager_accounting_daily_settlement.settled',
} as const;

export const MANAGER_DAILY_SETTLEMENT_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'ACCOUNTING.DAILY_SETTLEMENT.VALIDATION_FAILED',
    messageKey: 'errors.manager_accounting_daily_settlement.validationFailed',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'ACCOUNTING.DAILY_SETTLEMENT.FORBIDDEN',
    messageKey: 'errors.manager_accounting_daily_settlement.forbidden',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ACCOUNTING.DAILY_SETTLEMENT.NOT_FOUND',
    messageKey: 'errors.manager_accounting_daily_settlement.notFound',
  },
  ALREADY_APPROVED: {
    error: 'CONFLICT',
    errorCode: 'ACCOUNTING.DAILY_SETTLEMENT.ALREADY_APPROVED',
    messageKey: 'errors.manager_accounting_daily_settlement.alreadyApproved',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ACCOUNTING.DAILY_SETTLEMENT.CONFLICT',
    messageKey: 'errors.manager_accounting_daily_settlement.conflict',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ACCOUNTING.DAILY_SETTLEMENT.DB_UNAVAILABLE',
    messageKey: 'errors.manager_accounting_daily_settlement.databaseUnavailable',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ACCOUNTING.DAILY_SETTLEMENT.TX_FAILED',
    messageKey: 'errors.manager_accounting_daily_settlement.transactionFailed',
  },
} as const;
