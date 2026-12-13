'use client';

import { AdminAccountingDeleteConfirmationDialog } from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/components/AdminAccountingDeleteConfirmationDialog';
import AdminAccountsExpensesAddPage from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/components/AdminAccountsExpensesAddPage';
import AdminAccountsExpensesApprovalModal from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/components/AdminAccountsExpensesApprovalModal';
import AdminAccountsExpensesFilterSection, {
  type AdminAccountsExpensesCategoryFilter,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/components/AdminAccountsExpensesFilterSection';
import AdminAccountsExpensesHeaderSection from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/components/AdminAccountsExpensesHeaderSection';
import AdminAccountsExpensesKpiSection from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/components/AdminAccountsExpensesKpiSection';
import AdminAccountsExpensesRejectionModal from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/components/AdminAccountsExpensesRejectionModal';
import AdminAccountsExpensesTableSection from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/components/AdminAccountsExpensesTableSection';
import AdminAccountsExpenseVoucherModal from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/components/AdminAccountsExpenseVoucherModal';
import { ADMIN_ACCOUNTS_EXPENSES_ROUTES } from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/config/admin_accounts_expenses.url_config';
import { useAdminAccountsExpensesData } from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/hooks/useAdminAccountsExpensesData';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import type {
  AdminAccountsExpensesRouteView,
  AdminAccountsExpensesStatusFilter,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import {
  type AdminExpenseTimeRange,
  exportAdminExpensesCsv,
  exportAdminExpensesExcel,
  filterAdminExpenses,
  getExpenseTimeRangeLabel,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/utils/adminAccountsExpensesExports';
import { AlertTriangle, Calendar, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

export { AdminAccountingDeleteConfirmationDialog };

export function AdminAccountsExpensesPage({ view = 'list' }: { view?: AdminAccountsExpensesRouteView }) {
  const router = useRouter();
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const { expenses, isLoading, isError, errorMessage, refetch, selectedBranch, isAllBranches, handleAddExpense, handleDelete, handleApproveExpense, handleRejectExpense } =
    useAdminAccountsExpensesData();
  const [catFilter, setCatFilter] = useState<AdminAccountsExpensesCategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<AdminAccountsExpensesStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState<AdminAccountingExpense | null>(null);
  const [pendingApprove, setPendingApprove] = useState<AdminAccountingExpense | null>(null);
  const [pendingReject, setPendingReject] = useState<AdminAccountingExpense | null>(null);
  const [timeRange, setTimeRange] = useState<AdminExpenseTimeRange>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [viewingVoucher, setViewingVoucher] = useState<AdminAccountingExpense | null>(null);

  const visibleExpenses = useMemo(
    () => filterAdminExpenses(expenses, { isAllBranches, selectedBranch, catFilter, statusFilter, searchQuery, timeRange, customStartDate, customEndDate }),
    [expenses, isAllBranches, selectedBranch, catFilter, statusFilter, searchQuery, timeRange, customStartDate, customEndDate]
  );

  const timeRangeLabel = useMemo(() => getExpenseTimeRangeLabel(timeRange), [timeRange]);

  if (view === 'add') {
    return (
      <AdminAccountsExpensesAddPage
        onSaveExpense={handleAddExpense}
        onCancel={() => router.push(ADMIN_ACCOUNTS_EXPENSES_ROUTES.route)}
      />
    );
  }

  const pendingCount = expenses.filter((e) => e.status === 'PENDING_APPROVAL').length;

  return (
    <div className="space-y-6 pb-10">
      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage || 'Failed to load expenses.'}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-surface-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {isLoading && expenses.length === 0 && (
        <div role="status" aria-label="Loading expenses" className="h-24 w-full rounded-xl border border-border bg-surface-card motion-safe:animate-pulse" />
      )}


      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <AdminAccountsExpensesHeaderSection
          onAddExpense={() => router.push(ADMIN_ACCOUNTS_EXPENSES_ROUTES.create)}
          canMutate={true}
          onExportCsv={() => exportAdminExpensesCsv(visibleExpenses)}
          onExportExcel={() => exportAdminExpensesExcel(visibleExpenses)}
        />
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-surface-highlight p-2 shadow-card self-start max-w-full">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-card p-1 border border-border max-w-full">
            {(['all', 'today', 'this_week', 'this_month', 'last_month', 'custom'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setTimeRange(r)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors ${
                  timeRange === r ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {r === 'all' ? 'All Time' : r === 'today' ? 'Today' : r === 'this_week' ? 'This Week' : r === 'this_month' ? 'This Month' : r === 'last_month' ? 'Last Month' : <><Calendar className="h-3 w-3" aria-hidden="true" />Custom</>}
              </button>
            ))}
          </div>
          {timeRange === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} aria-label="Start date" className="rounded-lg border border-border bg-input px-2.5 py-1 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-primary" />
              <span className="text-text-secondary">to</span>
              <input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} aria-label="End date" className="rounded-lg border border-border bg-input px-2.5 py-1 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
          )}
        </div>
      </div>

      <AdminAccountsExpensesKpiSection expenses={expenses} visibleExpenses={visibleExpenses} timeRangeLabel={timeRangeLabel} />
      <AdminAccountsExpensesFilterSection
        value={catFilter}
        statusFilter={statusFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onChange={setCatFilter}
        onStatusChange={setStatusFilter}
        pendingCount={pendingCount}
        timeRange={timeRange}
        onTimeRangeChange={setTimeRange}
        customStartDate={customStartDate}
        onCustomStartDateChange={setCustomStartDate}
        customEndDate={customEndDate}
        onCustomEndDateChange={setCustomEndDate}
        onExportCsv={() => exportAdminExpensesCsv(visibleExpenses)}
        onExportExcel={() => exportAdminExpensesExcel(visibleExpenses)}
      />
      <AdminAccountsExpensesTableSection
        expenses={visibleExpenses}
        onRequestDelete={setPendingDelete}
        onRequestApprove={setPendingApprove}
        onRequestReject={setPendingReject}
        onViewVoucher={setViewingVoucher}
        canMutate={true}
      />
      <AdminAccountingDeleteConfirmationDialog
        open={pendingDelete !== null}
        title={t('DELETE_TITLE')}
        description={pendingDelete ? t('DELETE_DESCRIPTION', { description: pendingDelete.description }) : ''}
        confirmLabel={t('DELETE')}
        cancelLabel={t('CANCEL')}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => { if (pendingDelete) handleDelete(); setPendingDelete(null); }}
      />
      <AdminAccountsExpensesApprovalModal expense={pendingApprove} open={pendingApprove !== null} onConfirm={(id) => { void handleApproveExpense(id, () => setPendingApprove(null)); }} onCancel={() => setPendingApprove(null)} />
      <AdminAccountsExpensesRejectionModal expense={pendingReject} open={pendingReject !== null} onConfirm={(id, reason) => { void handleRejectExpense(id, reason, () => setPendingReject(null)); }} onCancel={() => setPendingReject(null)} />
      <AdminAccountsExpenseVoucherModal
        expense={viewingVoucher}
        isOpen={viewingVoucher !== null}
        onClose={() => setViewingVoucher(null)}
        onApprove={(exp) => { void handleApproveExpense(exp.id, () => setViewingVoucher(null)); }}
        onReject={(exp) => { setViewingVoucher(null); setPendingReject(exp); }}
      />
    </div>
  );
}

export default AdminAccountsExpensesPage;
export type { AdminAccountsExpensesRouteView };
