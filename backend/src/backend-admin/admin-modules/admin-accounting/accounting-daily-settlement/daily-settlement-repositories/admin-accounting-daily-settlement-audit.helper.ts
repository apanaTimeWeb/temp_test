// RESPONSIBILITY: Canonical Rule 50 outbox envelope and complete audit snapshot builders for daily cash settlements.
// FLOW: AdminAccountingDailySettlementService -> audit.helper.ts -> WriteRepository

import { ADMIN_ACCOUNTING_SETTLEMENT_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';

import type {
  AdminAccountingDailySettlementDomain,
  AdminAccountingServerCashbookSummary,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';
import type { AdminAccountingDailySettlementCreateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement-create.dto.js';
import type { SettlementCashbookComparison } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-types/admin-accounting-daily-settlement.types.js';

/** Builds side-by-side client-submitted vs server-derived cashbook snapshot for tampering audits. */
export function buildSettlementCashbookComparison(
  dto: AdminAccountingDailySettlementCreateDto,
  serverCashbook: AdminAccountingServerCashbookSummary,
): SettlementCashbookComparison {
  return {
    clientSubmitted: {
      openingCashMinor: String(dto.openingCashMinor),
      cashCollectedMinor: String(dto.cashCollectedMinor),
      upiCollectedMinor: String(dto.upiCollectedMinor),
      expensesPaidMinor: String(dto.expensesPaidMinor),
      actualHandoverCashMinor: String(dto.actualHandoverCashMinor),
      currency: dto.currency ? dto.currency.trim().toUpperCase() : null,
    },
    serverDerived: {
      cashCollectedMinor: serverCashbook.cashCollectedMinor,
      upiCollectedMinor: serverCashbook.upiCollectedMinor,
      digitalCollectedMinor: serverCashbook.digitalCollectedMinor,
      expensesPaidMinor: serverCashbook.cashExpensesMinor,
      expectedClosingCashMinor: serverCashbook.expectedClosingCashMinor,
      differenceMinor: serverCashbook.differenceMinor,
      currency: serverCashbook.currency,
      paymentCount: serverCashbook.paymentCount,
      expenseCount: serverCashbook.expenseCount,
      hasServerRecords: serverCashbook.hasServerRecords,
    },
  };
}

/** Builds the complete mutable state snapshot of a daily settlement for audit oldValue/newValue diffs. */
export function buildSettlementAuditSnapshot(
  settlement: AdminAccountingDailySettlementDomain,
  comparison?: SettlementCashbookComparison,
): Record<string, unknown> {
  return {
    branchId: settlement.branchId,
    settlementDate: settlement.settlementDate,
    shiftName: settlement.shiftName,
    status: settlement.status,
    resolutionAction: settlement.resolutionAction,
    discrepancyReason: settlement.discrepancyReason ?? null,
    adminNotes: settlement.adminNotes,
    approvedBy: settlement.approvedBy,
    approvedAt: settlement.approvedAt,
    expectedClosingCashMinor: settlement.expectedClosingCashMinor,
    actualHandoverCashMinor: settlement.actualHandoverCashMinor,
    differenceMinor: settlement.differenceMinor,
    currency: settlement.currency,
    ...(settlement.serverCashbook ? { serverCashbook: settlement.serverCashbook } : {}),
    ...(comparison ? { clientSubmitted: comparison.clientSubmitted, serverDerived: comparison.serverDerived } : {}),
  };
}

/** Builds a canonical Rule 50 outbox event payload aligned across Admin and Manager settlement producers. */
export function buildSettlementOutboxPayload(input: {
  readonly eventType: string;
  readonly libraryId: string;
  readonly actorId: string;
  readonly requestId: string;
  readonly settlement: AdminAccountingDailySettlementDomain;
  readonly comparison?: SettlementCashbookComparison;
}): Record<string, unknown> {
  const { eventType, libraryId, actorId, requestId, settlement, comparison } = input;
  return {
    eventName: eventType,
    eventVersion: ADMIN_ACCOUNTING_SETTLEMENT_OUTBOX_SCHEMA_VERSION,
    tenantScope: { libraryId, branchId: settlement.branchId },
    aggregateId: settlement.id,
    occurredAt: new Date().toISOString(),
    correlationId: requestId,
    actorId,
    libraryId,
    branchId: settlement.branchId,
    settlementId: settlement.id,
    settlementDate: settlement.settlementDate,
    shiftName: settlement.shiftName,
    status: settlement.status,
    resolutionAction: settlement.resolutionAction,
    differenceMinor: settlement.differenceMinor,
    currency: settlement.currency,
    ...(settlement.serverCashbook ? { serverCashbook: settlement.serverCashbook } : {}),
    ...(comparison ? { clientSubmitted: comparison.clientSubmitted, serverDerived: comparison.serverDerived } : {}),
  };
}
