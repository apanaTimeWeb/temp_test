// RESPONSIBILITY: Pure domain models for expense categories and expense records (Rule 89).
// FLOW: AdminAccountingExpensesCommandController | AdminAccountingExpensesQueryController | AdminAccountingExpensesRepository | AdminAccountingExpensesService -> admin-accounting-expenses.domain.ts

export interface AdminAccountingExpenseCategoryDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly name: string;
  readonly color: string;
}

export interface AdminAccountingExpenseDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string;
  readonly expenseDate: string;
  readonly categoryId: string | null;
  readonly categoryName: string;
  readonly description: string;
  readonly amountMinor: string;
  readonly currency: string;
  readonly paidBy: string;
  readonly mode: string;
  readonly vendorName: string | null;
  readonly voucherNo: string | null;
  readonly receiptUrl: string | null;
  readonly isPettyCashRequest: boolean;
  readonly requestedBy: string | null;
  readonly status: string;
  readonly rejectionReason: string | null;
  readonly approvedBy: string | null;
  readonly approvedAt: string | null;
  readonly notes: string | null;
  readonly createdAt: string;
}

export interface AdminAccountingExpenseCurrencyKpi {
  readonly currency: string;
  readonly totalCount: number;
  readonly pendingCount: number;
  readonly approvedCount: number;
  readonly rejectedCount: number;
  readonly categoryCount: number;
  readonly approvedTotalMinor: string;
  readonly pendingTotalMinor: string;
  readonly rejectedTotalMinor: string;
  readonly activeTotalMinor: string;
}

export interface AdminAccountingExpensesKpisDomain {
  readonly totalCount: number;
  readonly pendingCount: number;
  readonly approvedCount: number;
  readonly rejectedCount: number;
  readonly categoryCount: number;
  readonly approvedTotalMinor: string;
  readonly pendingTotalMinor: string;
  readonly rejectedTotalMinor: string;
  readonly activeTotalMinor: string;
  readonly currency: string;
  readonly byCurrency: AdminAccountingExpenseCurrencyKpi[];
  readonly businessDate?: string;
  readonly timezone: string;
  readonly dateScope: {
    readonly mode: 'all' | 'range';
    readonly startDate: string | null;
    readonly endDate: string | null;
  };
}
