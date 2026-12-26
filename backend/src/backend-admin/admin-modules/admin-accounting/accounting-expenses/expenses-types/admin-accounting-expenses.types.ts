// RESPONSIBILITY: Isolated TypeScript interfaces for accounting-expenses repository inputs and SQL row shapes (Rule 4).
// FLOW: repositories | mappers | services -> admin-accounting-expenses.types.ts

import type {
  AdminAccountingExpenseDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

export interface ExpenseRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly expense_date: string;
  readonly category_id: string | null;
  readonly category_name: string;
  readonly description: string;
  readonly amount_minor: string;
  readonly currency: string;
  readonly paid_by: string;
  readonly mode: string;
  readonly vendor_name: string | null;
  readonly voucher_no: string | null;
  readonly receipt_url: string | null;
  readonly is_petty_cash_request: boolean;
  readonly requested_by: string | null;
  readonly status: string;
  readonly rejection_reason: string | null;
  readonly approved_by: string | null;
  readonly approved_at: Date | string | null;
  readonly notes: string | null;
  readonly created_at: Date | string;
}

export interface ExpenseCategoryRow {
  readonly id: string;
  readonly library_id: string;
  readonly name: string;
  readonly color: string;
}

export interface ExpenseListFilters {
  readonly page?: number;
  readonly limit?: number;
  readonly status?: string;
  readonly categoryId?: string;
  readonly categoryName?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly search?: string;
}

export interface ExpenseListResult {
  readonly items: AdminAccountingExpenseDomain[];
  readonly total: number;
}

export interface CreateExpenseInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly expenseDate: string;
  readonly categoryId: string | null;
  readonly categoryName: string;
  readonly description: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly paidBy: string;
  readonly mode: string;
  readonly vendorName: string | null;
  readonly receiptUrl: string | null;
  readonly isPettyCashRequest: boolean;
  readonly requestedBy: string | null;
  readonly notes: string | null;
  readonly actorRole?: string | null;
}

export interface ExpenseAuditLogInput {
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

export interface ExpenseOutboxEventInput {
  readonly eventId: string;
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface DeletedExpenseSnapshot {
  readonly id: string;
  readonly branchId: string;
  readonly status: string;
  readonly amountMinor: string;
  readonly currency: string;
  readonly voucherNo: string | null;
}

export interface ExpenseKpiFilters {
  readonly categoryId?: string;
  readonly categoryName?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly search?: string;
}

export interface ExpenseKpiCurrencyRow {
  readonly currency: string;
  readonly total_count?: number;
  readonly pending_count?: number;
  readonly approved_count?: number;
  readonly rejected_count?: number;
  readonly category_count?: number;
  readonly approved_total_minor?: string;
  readonly pending_total_minor?: string;
  readonly rejected_total_minor?: string;
  readonly active_total_minor?: string;
}

export interface ExpenseKpiSummaryRow extends ExpenseKpiCurrencyRow {
  readonly business_date?: string;
  readonly timezone?: string;
}
