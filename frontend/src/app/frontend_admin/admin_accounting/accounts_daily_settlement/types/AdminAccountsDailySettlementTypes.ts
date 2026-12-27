// types/AdminAccountsDailySettlementTypes.ts

export type SettlementStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'DISCREPANCY_FLAGGED';

export type DiscrepancyResolutionAction = 'DEDUCT_SALARY' | 'CARRY_FORWARD' | 'IMMEDIATE_DEPOSIT' | 'WRITE_OFF';

export interface DailySettlementRecord {
  id: string;
  date: string;
  branchId: string;
  branchName: string;
  shiftName: string;
  managerId: string;
  managerName: string;
  currency?: string;
  openingCash: number; // in minor units
  cashCollected: number; // in minor units
  upiCollected: number; // in minor units
  expensesPaid: number; // in minor units
  expectedClosingCash: number; // in minor units
  actualHandoverCash: number; // in minor units
  difference: number; // in minor units (actual - expected)
  bankDepositSlipUrl?: string | null;
  bankReferenceNumber?: string | null;
  managerNotes?: string | null;
  adminNotes?: string | null;
  status: SettlementStatus;
  discrepancyReason?: string | null;
  resolutionAction?: DiscrepancyResolutionAction | null;
  resolutionNotes?: string | null;
  createdAt: string;
  approvedAt?: string | null;
  approvedBy?: string | null;
}

export interface DailySettlementCurrencyKpi {
  currency: string;
  totalSettlements: number;
  pendingApprovalCount: number;
  approvedCount: number;
  discrepancyCount: number;
  expectedCashToday: number;
  clearedCashToday: number;
  pendingHandoverAmount: number;
  discrepancyShortageAmount: number;
  discrepancySurplusAmount: number;
}

export interface DailySettlementKpiDateScope {
  mode: 'today' | 'range' | 'all';
  startDate: string | null;
  endDate: string | null;
}

export interface DailySettlementKpiSummary {
  expectedCashToday: number; // in minor units
  clearedCashToday: number; // in minor units
  pendingHandoverAmount: number; // in minor units
  discrepancyShortageAmount: number; // in minor units
  discrepancySurplusAmount?: number; // in minor units
  totalPendingCount: number;
  totalFlaggedCount: number;
  currency?: string;
  byCurrency?: DailySettlementCurrencyKpi[];
  businessDate?: string;
  timezone?: string;
  dateScope?: DailySettlementKpiDateScope;
}

export interface DailySettlementKpiFilterParams {
  branchId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface DailySettlementFilterParams {
  branchId?: string;
  status?: SettlementStatus | 'ALL';
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ApproveSettlementPayload {
  settlementId: string;
  adminNotes?: string;
  verifiedCashAmount: number;
}

export interface FlagDiscrepancyPayload {
  settlementId: string;
  discrepancyReason: string;
  adminNotes: string;
  resolutionAction?: DiscrepancyResolutionAction;
}

export interface CreateDailySettlementPayload {
  branchId: string;
  settlementDate: string;
  shiftName: string;
  managerId: string;
  managerName?: string;
  openingCashMinor: number;
  cashCollectedMinor: number;
  upiCollectedMinor: number;
  expensesPaidMinor: number;
  actualHandoverCashMinor: number;
  currency?: string;
  bankDepositSlipUrl?: string;
  bankReferenceNumber?: string;
  managerNotes?: string;
}

