// RESPONSIBILITY: Local domain event constants for accounting-daily-settlement (Rule 0A.2 item 7, Rule 50).
// FLOW: AdminAccountingDailySettlementWriteRepository -> public.outbox_events -> host event-registry.constants.ts

export const ADMIN_ACCOUNTING_DAILY_SETTLEMENT_EVENTS = {
  CREATED: 'ACCOUNTING.DAILY_SETTLEMENT.CREATED',
  APPROVED: 'ACCOUNTING.DAILY_SETTLEMENT.APPROVED',
  DISCREPANCY_FLAGGED: 'ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED',
} as const;

export type AdminAccountingDailySettlementEventName =
  (typeof ADMIN_ACCOUNTING_DAILY_SETTLEMENT_EVENTS)[keyof typeof ADMIN_ACCOUNTING_DAILY_SETTLEMENT_EVENTS];
