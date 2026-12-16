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
