import type { ADMIN_ACCOUNTING_EXPENSE_CATEGORIES } from '@/app/frontend_admin/admin_accounting/accounts_expenses/constants/admin_accounts_expenses.constants';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import type { ReactNode } from 'react';

export type AdminAccountsExpensesScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export interface AdminAccountsExpensesAddPageProps {
  onSaveExpense: (expense: AdminAccountingExpense) => Promise<boolean> | void;
  onCancel: () => void;
}

export interface AdminAccountingDeleteConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export type AdminAccountsExpensesCategoryFilter = 'all' | (typeof ADMIN_ACCOUNTING_EXPENSE_CATEGORIES)[number];
export type AdminAccountsExpensesStatusFilter = 'all' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

export interface AdminAccountsExpensesFilterSectionProps {
  value: AdminAccountsExpensesCategoryFilter;
  statusFilter?: AdminAccountsExpensesStatusFilter;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  onChange: (value: AdminAccountsExpensesCategoryFilter) => void;
  onStatusChange?: (status: AdminAccountsExpensesStatusFilter) => void;
  pendingCount?: number;
  timeRange?: 'all' | 'today' | 'this_week' | 'this_month' | 'last_month' | 'custom';
  onTimeRangeChange?: (range: 'all' | 'today' | 'this_week' | 'this_month' | 'last_month' | 'custom') => void;
  customStartDate?: string;
  onCustomStartDateChange?: (val: string) => void;
  customEndDate?: string;
  onCustomEndDateChange?: (val: string) => void;
  onExportCsv?: () => void;
  onExportExcel?: () => void;
}

export interface AdminAccountsExpensesHeaderSectionProps {
  onAddExpense: () => void;
  canMutate: boolean;
  onExportCsv?: () => void;
  onExportExcel?: () => void;
}

export interface AdminAccountsExpensesKpiSectionProps {
  expenses: readonly AdminAccountingExpense[];
  visibleExpenses: readonly AdminAccountingExpense[];
  timeRangeLabel?: string;
}

export type AdminAccountsExpensesRouteView = 'list' | 'add';

export interface AdminAccountsExpensesTableSectionProps {
  expenses: readonly AdminAccountingExpense[];
  onRequestDelete: (expense: AdminAccountingExpense) => void;
  onRequestApprove?: (expense: AdminAccountingExpense) => void;
  onRequestReject?: (expense: AdminAccountingExpense) => void;
  onViewVoucher?: (expense: AdminAccountingExpense) => void;
  canMutate: boolean;
}

export interface AdminAccountsExpensesApprovalModalProps {
  expense: AdminAccountingExpense | null;
  open: boolean;
  isSubmitting?: boolean;
  onConfirm: (expenseId: number) => void;
  onCancel: () => void;
}

export interface AdminAccountsExpensesRejectionModalProps {
  expense: AdminAccountingExpense | null;
  open: boolean;
  isSubmitting?: boolean;
  onConfirm: (expenseId: number, reason: string) => void;
  onCancel: () => void;
}

export type RouteSearchParams = Record<string, string | string[] | undefined>;

export interface AdminAccountsExpensesHarnessProps {
  children: ReactNode;
  scenario?: AdminAccountsExpensesScenario;
}
