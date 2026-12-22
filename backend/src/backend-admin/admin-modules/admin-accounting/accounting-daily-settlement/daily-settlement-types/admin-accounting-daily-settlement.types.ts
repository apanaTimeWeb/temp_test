// RESPONSIBILITY: Isolated TypeScript interfaces for accounting-daily-settlement repository inputs and SQL row shapes (Rule 4).
// FLOW: repositories | mappers | services -> admin-accounting-daily-settlement.types.ts

import type {
  AdminAccountingDailySettlementDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

export interface SettlementRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly settlement_date: string;
  readonly shift_name: string;
  readonly manager_id: string;
  readonly manager_name: string | null;
  readonly opening_cash_minor: string;
  readonly cash_collected_minor: string;
  readonly upi_collected_minor: string;
  readonly expenses_paid_minor: string;
  readonly expected_closing_cash_minor: string;
  readonly actual_handover_cash_minor: string;
  readonly difference_minor: string;
  readonly currency: string;
  readonly bank_deposit_slip_url: string | null;
  readonly bank_reference_number: string | null;
  readonly manager_notes: string | null;
  readonly admin_notes: string | null;
  readonly status: string;
  readonly discrepancy_reason?: string | null;
  readonly resolution_action: string | null;
  readonly approved_by: string | null;
  readonly approved_at: Date | string | null;
  readonly created_at: Date | string;
}

export interface SettlementListFilters {
  readonly page?: number;
  readonly limit?: number;
  readonly status?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly search?: string;
}

export interface SettlementListResult {
  readonly items: AdminAccountingDailySettlementDomain[];
  readonly total: number;
}

export interface CreateSettlementInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly settlementDate: string;
  readonly shiftName: string;
  readonly managerId: string;
  readonly managerName: string | null;
  readonly openingCashMinor: number;
  readonly cashCollectedMinor: number;
  readonly upiCollectedMinor: number;
  readonly expensesPaidMinor: number;
  readonly actualHandoverCashMinor: number;
  readonly currency: string;
  readonly bankDepositSlipUrl: string | null;
  readonly bankReferenceNumber: string | null;
  readonly managerNotes: string | null;
}

export interface VerifySettlementInput {
  readonly status: 'APPROVED' | 'DISCREPANCY_FLAGGED';
  readonly resolutionAction: string | null;
  readonly approvedBy: string;
  readonly adminNotes: string | null;
  readonly discrepancyReason?: string | null;
  readonly verifiedCashAmount?: number;
}

export interface SettlementAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string | null;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly detail: string;
}

export interface SettlementOutboxEventInput {
  readonly eventId: string;
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface KpiQueryRow {
  readonly total_settlements: number;
  readonly pending_approval_count: number;
  readonly approved_count: number;
  readonly discrepancy_count: number;
  readonly total_cash_collected_minor: string;
  readonly total_upi_collected_minor: string;
  readonly total_difference_minor: string;
  readonly expected_cash_minor?: string;
  readonly cleared_cash_minor?: string;
  readonly pending_handover_minor?: string;
  readonly discrepancy_shortage_minor?: string;
  readonly currency?: string | null;
}
