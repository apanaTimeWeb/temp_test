// RESPONSIBILITY: Domain contracts for manager branch expenses.
// FLOW: ManagerAccountingExpensesCommandController | ManagerAccountingExpensesQueryController | ManagerAccountingExpensesRepository | ManagerAccountingExpensesService -> manager-accounting-expenses.domain.ts

export interface ManagerAccountingExpenseDomain {
  id: string;
  branchId: string;
  expenseDate: string;
  categoryId: string | null;
  categoryName: string;
  description: string;
  amountMinor: number;
  currency: string;
  paidBy: string | null;
  mode: string;
  vendorName: string | null;
  voucherNo: string | null;
  receiptUrl: string | null;
  isPettyCashRequest: boolean;
  requestedBy: string | null;
  status: string;
  notes: string | null;
}
