// RESPONSIBILITY: Domain contracts for manager daily cash settlements and KPIs.
// FLOW: ManagerAccountingDailySettlementCommandController | ManagerAccountingDailySettlementQueryController | ManagerAccountingDailySettlementRepository | ManagerAccountingDailySettlementRepositoryBase | +1 more -> manager-accounting-daily-settlement.domain.ts

export interface ManagerDailySettlementDomain {
  id: string;
  branchId: string;
  settlementDate: string;
  shiftName: string;
  managerId: string | null;
  managerName: string;
  openingCashMinor: number;
  cashCollectedMinor: number;
  upiCollectedMinor: number;
  cardCollectedMinor?: number;
  bankCollectedMinor?: number;
  expensesPaidMinor: number;
  expectedClosingCashMinor: number;
  actualHandoverCashMinor: number;
  retainedFloatMinor?: number;
  differenceMinor: number;
  currency: string;
  bankDepositSlipUrl: string | null;
  bankReferenceNumber: string | null;
  managerNotes: string | null;
  status: string;
}

export interface ManagerDailySettlementKpisDomain {
  totalCashCollectedMinor: number;
  totalUpiCollectedMinor: number;
  totalCardCollectedMinor?: number;
  totalBankCollectedMinor?: number;
  totalExpensesMinor: number;
  netExpectedCashMinor: number;
  pendingCount: number;
  pendingApprovalCount?: number;
  discrepancyCount?: number;
  settledCount: number;
  currency?: string;
}

export interface ManagerDailySettlementShiftOptionDomain {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}
