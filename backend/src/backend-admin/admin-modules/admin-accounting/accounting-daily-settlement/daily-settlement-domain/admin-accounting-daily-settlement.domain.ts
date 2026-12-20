// RESPONSIBILITY: Pure domain models for daily cash settlements and KPIs (Rule 89, Rule 82A).
// FLOW: repositories | mappers | services | controllers -> admin-accounting-daily-settlement.domain.ts

export interface AdminAccountingDailySettlementDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string;
  readonly settlementDate: string;
  readonly shiftName: string;
  readonly managerId: string;
  readonly managerName: string | null;
  readonly openingCashMinor: string;
  readonly cashCollectedMinor: string;
  readonly upiCollectedMinor: string;
  readonly expensesPaidMinor: string;
  readonly expectedClosingCashMinor: string;
  readonly actualHandoverCashMinor: string;
  readonly differenceMinor: string;
  readonly currency: string;
  readonly bankDepositSlipUrl: string | null;
  readonly bankReferenceNumber: string | null;
  readonly managerNotes: string | null;
  readonly adminNotes: string | null;
  readonly status: string;
  readonly discrepancyReason?: string | null;
  readonly resolutionAction: string | null;
  readonly approvedBy: string | null;
  readonly approvedAt: string | null;
  readonly createdAt: string;
}

/**
 * KPI projection preserving legacy summary fields and providing complete Rule 82A frontend contract fields.
 * Monetary amounts remain integer minor-unit strings (BIGINT precision, Rule 73/109).
 */
export interface AdminAccountingDailySettlementKpisDomain {
  readonly totalSettlements: number;
  readonly pendingApprovalCount: number;
  readonly approvedCount: number;
  readonly discrepancyCount: number;
  readonly totalCashCollectedMinor: string;
  readonly totalUpiCollectedMinor: string;
  readonly totalDifferenceMinor: string;
  readonly expectedCashMinor: string;
  readonly clearedCashMinor: string;
  readonly pendingHandoverMinor: string;
  readonly discrepancyShortageMinor: string;
  readonly totalPendingCount: number;
  readonly totalFlaggedCount: number;
  readonly currency: string;
}
