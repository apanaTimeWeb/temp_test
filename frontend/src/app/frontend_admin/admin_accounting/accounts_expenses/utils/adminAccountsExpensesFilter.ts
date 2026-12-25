// RESPONSIBILITY: Client-side filter matcher for loaded expense rows.
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import type {
  AdminAccountsExpensesCategoryFilter,
  AdminAccountsExpensesStatusFilter,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import type { AdminExpenseTimeRange } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/adminAccountsExpensesDateRange';

export {
  escapeExpenseHtml,
  getExpenseTimeRangeLabel,
  resolveExpenseTimeRangeDates,
  type AdminExpenseTimeRange,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/adminAccountsExpensesDateRange';

export function filterAdminExpenses(
  expenses: AdminAccountingExpense[],
  opts: {
    isAllBranches: boolean;
    selectedBranch: { id?: string; name: string } | null;
    catFilter: AdminAccountsExpensesCategoryFilter;
    statusFilter: AdminAccountsExpensesStatusFilter;
    searchQuery: string;
    timeRange: AdminExpenseTimeRange;
    customStartDate: string;
    customEndDate: string;
  },
): AdminAccountingExpense[] {
  const { isAllBranches, selectedBranch, catFilter, statusFilter, searchQuery, timeRange, customStartDate, customEndDate } = opts;
  return expenses.filter((expense) => {
    if (!isAllBranches && selectedBranch) {
      const matchesBranchId = Boolean(selectedBranch.id && expense.branchId && expense.branchId.trim().toLowerCase() === selectedBranch.id.trim().toLowerCase());
      const matchesBranchName = Boolean(expense.branchName && selectedBranch.name && expense.branchName.trim().toLowerCase() === selectedBranch.name.trim().toLowerCase());
      if (!matchesBranchId && !matchesBranchName) return false;
    }
    if (catFilter !== 'all' && expense.category !== catFilter) return false;
    if (statusFilter !== 'all' && (expense.status ?? 'APPROVED') !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const match =
        expense.description?.toLowerCase().includes(q) ||
        expense.paidBy?.toLowerCase().includes(q) ||
        expense.category?.toLowerCase().includes(q) ||
        expense.branchName?.toLowerCase().includes(q) ||
        expense.voucherNo?.toLowerCase().includes(q) ||
        expense.vendorName?.toLowerCase().includes(q) ||
        expense.notes?.toLowerCase().includes(q) ||
        expense.requestedBy?.toLowerCase().includes(q);
      if (!match) return false;
    }
    if (timeRange !== 'all' && expense.date) {
      const parseLocalDate = (raw: string) => (/^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw));
      const d = parseLocalDate(expense.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (timeRange === 'today') {
        const end = new Date(today);
        end.setHours(23, 59, 59, 999);
        if (!(d >= today && d <= end)) return false;
      } else if (timeRange === 'this_week') {
        const ws = new Date(today);
        ws.setDate(today.getDate() - today.getDay());
        if (d < ws) return false;
      } else if (timeRange === 'this_month') {
        if (d < new Date(today.getFullYear(), today.getMonth(), 1)) return false;
      } else if (timeRange === 'last_month') {
        const lms = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lme = new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59, 999);
        if (d < lms || d > lme) return false;
      } else if (timeRange === 'custom') {
        if (customStartDate && d < parseLocalDate(customStartDate)) return false;
        if (customEndDate) {
          const ce = parseLocalDate(customEndDate);
          ce.setHours(23, 59, 59, 999);
          if (d > ce) return false;
        }
      }
    }
    return true;
  });
}
