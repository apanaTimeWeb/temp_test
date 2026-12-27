// RESPONSIBILITY: Isolated type contracts for manager daily cash settlements (Rule 4).
// FLOW: repositories | services | controllers -> manager-accounting-daily-settlement.types.ts

import type { ManagerDailySettlementDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type { ManagerDailySettlementStatusFilter } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';

export interface ManagerDailySettlementRow {
  readonly id: string;
  readonly branchId: string;
  readonly settlementDate: string;
  readonly shiftName: string;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly openingCashMinor: string | number;
  readonly cashCollectedMinor: string | number;
  readonly upiCollectedMinor: string | number;
  readonly cardCollectedMinor?: string | number;
  readonly bankCollectedMinor?: string | number;
  readonly expensesPaidMinor: string | number;
  readonly expectedClosingCashMinor: string | number;
  readonly actualHandoverCashMinor: string | number;
  readonly retainedFloatMinor?: string | number;
  readonly differenceMinor: string | number;
  readonly currency: string;
  readonly bankDepositSlipUrl: string | null;
  readonly bankReferenceNumber: string | null;
  readonly managerNotes: string | null;
  readonly status: string;
}

export interface ManagerDailySettlementKpiRow {
  readonly totalCashCollectedMinor: string | number;
  readonly totalUpiCollectedMinor: string | number;
  readonly totalCardCollectedMinor?: string | number;
  readonly totalBankCollectedMinor?: string | number;
  readonly totalExpensesMinor: string | number;
  readonly pendingCount: string | number;
  readonly pendingApprovalCount?: string | number;
  readonly discrepancyCount?: string | number;
  readonly settledCount: string | number;
  readonly currency?: string;
}

export interface ManagerDailySettlementListFilters {
  readonly branchId?: string;
  readonly date?: string;
  readonly allDates?: boolean;
  readonly status?: ManagerDailySettlementStatusFilter;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerDailySettlementListResult {
  readonly items: ManagerDailySettlementDomain[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface ManagerDailySettlementActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
}

export interface ManagerDailySettlementExportResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
  readonly totalMatching?: number;
  readonly truncated?: boolean;
}

export interface ManagerDailySettlementAuditLogInput {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly libraryId: string;
  readonly oldValue: Readonly<Record<string, unknown>> | null;
  readonly newValue: Readonly<Record<string, unknown>>;
  readonly detail: string;
}

export interface ManagerDailySettlementOutboxEventInput {
  readonly eventId: string;
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface ManagerDailySettlementPersistResult {
  readonly settlement: ManagerDailySettlementDomain;
  readonly previousStatus: string | null;
  readonly isUpdate: boolean;
}
