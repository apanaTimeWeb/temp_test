/** Module-local component props and UI/state types for manager accounts_expenses. */
import type {
  MANAGER_ACCOUNTING_PAYMENT_MODES,
  ManagerAccountsExpensesPaymentMode,
  ManagerAccountsExpensesSource,
  ManagerExpensesTimeHorizon,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import type { ManagerAccountsExpensesSearchParams } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesMainTypes';
import type { ReactNode } from 'react';

export type { ManagerExpensesTimeHorizon };

export type ManagerAccountsExpensesExpenseSample = {
  id: number;
  backendId?: string;
  branchId?: string | null;
  requestedBy?: string | null;
  date: string;
  category: string;
  description: string;
  amount: number;
  currency?: string;
  paidBy: string;
  mode: ManagerAccountsExpensesPaymentMode;
  source?: ManagerAccountsExpensesSource;
  voucherNo?: string;
  vendorName?: string;
  receiptUrl?: string;
  notes?: string;
  status?: string;
};

export interface CreateManagerExpensePayload {
  branchId?: string;
  expenseDate?: string;
  categoryId?: string;
  categoryName: string;
  description: string;
  amountMinor: number;
  mode: string;
  paidBy?: string;
  vendorName?: string;
  voucherNo?: string;
  receiptUrl?: string;
  isPettyCashRequest?: boolean;
  notes?: string;
}

export interface ManagerExpensesListQueryParams {
  page?: number;
  limit?: number;
  branchId?: string;
  status?: string;
  mode?: string;
  category?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface ManagerExpenseCategoryOption {
  id: string;
  name: string;
}

export type ManagerAccountsExpensesExpenseCategoryFilterProps = {
  categories: readonly string[];
  value: string;
  onChange: (value: string) => void;
  onViewCategories: () => void;
  labels: {
    filterByCategory: string;
    allCategories: string;
    viewCategories: string;
    moreCategories: string;
  };
};

export type ManagerAccountsExpensesExpenseSummaryCardsProps = {
  expenses: readonly ManagerAccountsExpensesExpenseSample[];
  visibleExpenses: readonly ManagerAccountsExpensesExpenseSample[];
  isError?: boolean;
  formatCurrency: (amount: number) => string;
  labels: {
    totalExpenses: string;
    thisMonth: string;
    entries: string;
    categories: string;
    cumulativeRecordedOutflow: string;
    pettyCashFloat: string;
    counterDrawerCash: (count: number) => string;
    bankOwnerAccount: string;
    directBankUpi: (count: number) => string;
    pendingApprovalSummary?: (amount: string, count: number) => string;
  };
  timeHorizonLabel?: string;
};

export type Labels = {
  date: string;
  category: string;
  description: string;
  amount: string;
  mode: string;
  paidBy: string;
  status?: string;
  actions: string;
  deleteUnavailable: string;
  deleteOwnerOnly?: string;
  pettyCashBadge: string;
  bankOwnerBadge: string;
  viewVoucherLabel: (description: string) => string;
  deleteVoucherTitle: string;
  deleteVoucherLabel: (id: string) => string;
  modeLabels: Record<ManagerAccountsExpensesPaymentMode, string>;
};

export type PaymentMode = (typeof MANAGER_ACCOUNTING_PAYMENT_MODES)[number];

export type CurrencyFormatter = (amount: number) => string;

export interface NativeCellParams<T = object> {
  data?: T;
  value?: string | number | boolean | null;
}

export interface NativeColumn<T = object> {
  field?: string;
  headerName?: string;
  sortable?: boolean;
  align?: 'left' | 'right';
  cellClass?: string | ((params: NativeCellParams<T>) => string);
  cellRenderer?: (params: NativeCellParams<T>) => ReactNode;
  valueFormatter?: (params: NativeCellParams<T>) => ReactNode;
}

export interface ManagerAccountsExpensesNativeTableLabels {
  previous: string;
  next: string;
  rowsPerPage: string;
  pageOf: (page: number, total: number) => string;
  showingRange: (start: number, end: number, total: number) => string;
  sortByLabel: (header: string, direction: string) => string;
  sortAsc: string;
  sortDesc: string;
  sortNone: string;
}

export interface ManagerAccountsExpensesNativeTableProps<T extends object> {
  rows: T[];
  columns: NativeColumn<T>[];
  getRowKey: (row: T) => string;
  labels: ManagerAccountsExpensesNativeTableLabels;
  renderMobileCard?: (row: T) => ReactNode;
}

export type Expense = ManagerAccountsExpensesExpenseSample;

export type ManagerAccountsExpensesExpenseLedgerProps = {
  rows: readonly ManagerAccountsExpensesExpenseSample[];
  columnDefs: NativeColumn<ManagerAccountsExpensesExpenseSample>[];
  emptyMessage: string;
  emptyDescription?: string;
  isFiltered?: boolean;
  onResetFilters?: () => void;
  onViewDetails?: (expense: ManagerAccountsExpensesExpenseSample) => void;
  onRequestDelete?: (expense: ManagerAccountsExpensesExpenseSample) => void;
  canDeleteExpense?: (expense: ManagerAccountsExpensesExpenseSample) => boolean;
  formatCurrency?: CurrencyFormatter;
};

export type ManagerAccountsExpensesPageProps = {
  searchParams?: Promise<ManagerAccountsExpensesSearchParams>;
};

export type ManagerAccountsExpensesSortDirection = 'asc' | 'desc';

export type ManagerAccountsExpensesCategoryTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'purple';
