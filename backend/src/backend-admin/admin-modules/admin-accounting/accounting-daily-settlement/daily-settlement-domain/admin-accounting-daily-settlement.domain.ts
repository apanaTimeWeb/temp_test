// RESPONSIBILITY: Pure domain models for daily cash settlements and KPIs (Rule 89, Rule 82A).
// FLOW: repositories | mappers | services | controllers -> admin-accounting-daily-settlement.domain.ts

export interface AdminAccountingServerCashbookSummary {
  readonly settlementDate: string;
  readonly timezone: string;
  readonly currency: string;
  readonly cashCollectedMinor: string;
  readonly upiCollectedMinor: string;
  readonly cardCollectedMinor?: string;
  readonly bankCollectedMinor?: string;
  readonly digitalCollectedMinor: string;
  readonly cashExpensesMinor: string;
  readonly expectedClosingCashMinor: string;
  readonly differenceMinor: string;
  readonly cashVarianceMinor: string;
  readonly expensesVarianceMinor: string;
  readonly paymentCount: number;
  readonly expenseCount: number;
  readonly hasServerRecords: boolean;
}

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
  readonly cardCollectedMinor?: string;
  readonly bankCollectedMinor?: string;
  readonly expensesPaidMinor: string;
  readonly expectedClosingCashMinor: string;
  readonly actualHandoverCashMinor: string;
  readonly retainedFloatMinor?: string;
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
  readonly serverCashbook?: AdminAccountingServerCashbookSummary | null;
}

export interface AdminAccountingDailySettlementCurrencyKpi {
  readonly currency: string;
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
  readonly discrepancySurplusMinor: string;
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
  readonly discrepancySurplusMinor?: string;
  readonly totalPendingCount: number;
  readonly totalFlaggedCount: number;
  readonly currency: string;
  readonly byCurrency?: readonly AdminAccountingDailySettlementCurrencyKpi[];
  readonly businessDate?: string;
  readonly timezone?: string;
  readonly dateScope?: {
    readonly mode: 'today' | 'range' | 'all';
    readonly startDate: string | null;
    readonly endDate: string | null;
  };
}
