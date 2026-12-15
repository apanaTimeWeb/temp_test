// RESPONSIBILITY: Pure domain model for daily cash settlements (Rule 89).
// FLOW: AdminAccountingDailySettlementCommandController | AdminAccountingDailySettlementQueryController | AdminAccountingDailySettlementRepository | AdminAccountingDailySettlementRepositoryBase | +1 more -> admin-accounting-daily-settlement.domain.ts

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
