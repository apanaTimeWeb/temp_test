// RESPONSIBILITY: Isolated type contracts for manager branch expenses (Rule 4).
// FLOW: repositories | services | controllers -> manager-accounting-expenses.types.ts

import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import type {
  ManagerExpensePaymentMode,
  ManagerExpenseStatusFilter,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';

export interface ManagerExpenseRow {
  readonly id: string;
  readonly branchId: string;
  readonly expenseDate: string;
  readonly categoryId: string | null;
  readonly categoryName: string;
  readonly description: string;
  readonly amountMinor: string | number;
  readonly currency: string;
  readonly paidBy: string | null;
  readonly mode: string;
  readonly vendorName: string | null;
  readonly voucherNo: string | null;
  readonly receiptUrl: string | null;
  readonly isPettyCashRequest: boolean;
  readonly requestedBy: string | null;
  readonly status: string;
  readonly notes: string | null;
}

export interface ManagerExpensesListFilters {
  readonly branchId?: string;
  readonly status?: ManagerExpenseStatusFilter;
  readonly mode?: ManagerExpensePaymentMode;
  readonly category?: string;
  readonly search?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerExpenseCategoryItem {
  readonly id: string;
  readonly name: string;
}

export interface ManagerExpensesListResult {
  readonly items: ManagerAccountingExpenseDomain[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface ManagerExpensesActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
}

export interface ManagerExpensesExportResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
  readonly totalMatching?: number;
  readonly truncated?: boolean;
}

export interface ManagerExpenseDeleteResult {
  readonly id: string;
  readonly deleted: boolean;
}

export interface ManagerExpenseSoftDeleteOutcome {
  readonly id: string;
  readonly branchId: string;
  readonly previousStatus: string;
  readonly amountMinor: number;
}
