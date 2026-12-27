'use client';
// RESPONSIBILITY: Main view composing time horizon, KPIs, filters, toolbar, ledger, and modals for accounts_expenses.
import { ManagerAccountsExpensesLoadingState } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/ManagerAccountsExpensesLoadingState';
import { ManagerAccountsExpensesAddExpenseModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_dialogs/ManagerAccountsExpensesAddExpenseModal';
import { ManagerAccountsExpensesDeleteConfirmModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_dialogs/ManagerAccountsExpensesDeleteConfirmModal';
import { ManagerAccountsExpensesDetailsModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_dialogs/ManagerAccountsExpensesDetailsModal';
import { ManagerAccountsExpensesCategoryReview } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesCategoryReview';
import ManagerAccountsExpensesExpenseCategoryFilter from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesExpenseCategoryFilter';
import ManagerAccountsExpensesExpenseSummaryCards from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesExpenseSummaryCards';
import { ManagerAccountsExpensesHeader } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesHeader';
import { ManagerAccountsExpensesSectionErrorBoundary } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesSectionErrorBoundary';
import { ManagerAccountsExpensesTimeHorizonBar } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesTimeHorizonBar';
import { ManagerAccountsExpensesToolbar } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesToolbar';
import { createManagerExpensesExpenseColumnDefinitions } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_table_parts/ManagerAccountsExpensesExpenseColumnDefinitions';
import type { NativeColumn } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_table_parts/ManagerAccountsExpensesNativeTable';
import ManagerAccountsExpensesExpenseLedger from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_widgets/ManagerAccountsExpensesExpenseLedger';
import { type ManagerExpensesTimeHorizon } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import { useManagerExpensesCurrencyFormatter } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/ManagerAccountsExpensesFormattingHook';
import { useManagerAccountsExpensesData } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/useManagerAccountsExpensesData';
import { useManagerAccountsExpensesFilters } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/useManagerAccountsExpensesFilters';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import type { ManagerAccountsExpensesMainProps } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesMainTypes';
import { resolveExpensesErrorMessage } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesErrorHelpers';
import { isExpenseInTimeHorizon } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesHelpers';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export type { ManagerExpensesTimeHorizon };

export default function ManagerAccountsExpensesPage({ view, id }: ManagerAccountsExpensesMainProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');
  const tErrors = useTranslations('manager.manager_expenses.errors');
  const formatCurrency = useManagerExpensesCurrencyFormatter();
  const data = useManagerAccountsExpensesData();
  const filters = useManagerAccountsExpensesFilters();

  const [isCategoryReviewOpen, setIsCategoryReviewOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [pendingDeleteExpense, setPendingDeleteExpense] = useState<Expense | null>(null);

  const timeHorizonOptions = useMemo<Array<{ id: ManagerExpensesTimeHorizon; label: string }>>(
    () => [
      { id: 'all', label: tUi('horizon_all_time') },
      { id: 'today', label: tUi('horizon_today') },
      { id: 'this_week', label: tUi('horizon_this_week') },
      { id: 'this_month', label: tUi('horizon_this_month') },
      { id: 'custom', label: tUi('horizon_custom_range') },
    ],
    [tUi],
  );

  const timeHorizonLabel = useMemo(() => {
    if (filters.timeHorizon === 'custom' && filters.customStartDate && filters.customEndDate) {
      return `${filters.customStartDate} - ${filters.customEndDate}`;
    }
    return timeHorizonOptions.find((h) => h.id === filters.timeHorizon)?.label ?? tUi('horizon_all_time');
  }, [filters.timeHorizon, filters.customStartDate, filters.customEndDate, timeHorizonOptions, tUi]);

  const handleSyncExpenses = async () => {
    setIsSyncing(true);
    try {
      await data.syncExpenses();
      toast.success(tUi('toast_sync_success'), { id: 'manager-expenses-sync' });
    } catch (err) {
      toast.error(resolveExpensesErrorMessage(err, tErrors), { id: 'manager-expenses-sync' });
    } finally {
      setIsSyncing(false);
    }
  };

  const visible = useMemo(
    () =>
      data.expenses.filter(
        (e) =>
          (filters.catFilter === 'all' || e.category === filters.catFilter) &&
          isExpenseInTimeHorizon(e.date, filters.timeHorizon, filters.customStartDate, filters.customEndDate),
      ),
    [data.expenses, filters.catFilter, filters.timeHorizon, filters.customStartDate, filters.customEndDate],
  );

  const searchedExpenses = useMemo(() => {
    const q = filters.debouncedSearchQuery.trim().toLowerCase();
    return visible.filter((e) => {
      const matchMode = filters.modeFilter === 'all' || e.mode.toLowerCase() === filters.modeFilter.toLowerCase();
      const matchQ =
        !q ||
        e.description.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.paidBy.toLowerCase().includes(q) ||
        e.mode.toLowerCase().includes(q) ||
        Boolean(e.voucherNo && e.voucherNo.toLowerCase().includes(q)) ||
        Boolean(e.source && e.source.toLowerCase().includes(q)) ||
        (q === 'petty' && (e.source === 'petty_cash' || (!e.source && e.mode === 'cash'))) ||
        (q === 'bank' && (e.source === 'bank_direct' || (!e.source && e.mode !== 'cash')));
      return matchMode && matchQ;
    });
  }, [visible, filters.modeFilter, filters.debouncedSearchQuery]);

  const canDeleteExpense = useCallback(
    (expense: Expense): boolean => {
      const status = (expense.status ?? 'PENDING_APPROVAL').trim().toUpperCase();
      if (status !== 'PENDING_APPROVAL') return false;
      if (data.isAdminRole) return true;
      if (expense.requestedBy === undefined) return true;
      if (expense.requestedBy === null || expense.requestedBy.trim() === '') return false;
      return Boolean(data.currentUserId) && expense.requestedBy.trim().toLowerCase() === data.currentUserId.trim().toLowerCase();
    },
    [data.currentUserId, data.isAdminRole],
  );

  const handleRequestDelete = useCallback((expense: Expense) => {
    setSelectedExpense(null);
    setPendingDeleteExpense(expense);
  }, []);

  const handleConfirmDelete = useCallback(
    async (expense: Expense) => {
      const ok = await data.removeExpense(expense);
      if (ok) setPendingDeleteExpense(null);
    },
    [data],
  );

  const handleResetFilters = () => {
    filters.resetFilters();
    toast.info(tUi('toast_filters_reset'), { id: 'manager-expenses-reset-filters' });
  };

  const colDefs: NativeColumn<Expense>[] = useMemo(
    () =>
      createManagerExpensesExpenseColumnDefinitions(
        {
          date: tUi('date'),
          category: tUi('category'),
          description: tUi('description'),
          amount: tUi('amount_inr'),
          mode: tUi('mode'),
          paidBy: tUi('paid_by'),
          status: tUi('status'),
          actions: tUi('actions'),
          deleteUnavailable: tUi('delete_unavailable'),
          pettyCashBadge: tUi('petty_cash_badge'),
          bankOwnerBadge: tUi('bank_owner_badge'),
          viewVoucherLabel: (description) => tUi('view_voucher_aria', { description }),
          deleteVoucherTitle: tUi('delete_voucher_title'),
          deleteVoucherLabel: (rowId) => tUi('delete_voucher_aria', { id: rowId }),
          modeLabels: { cash: tUi('cash'), upi: tUi('upi'), card: tUi('card'), bank: tUi('bank_transfer') },
        },
        formatCurrency,
        (expense) => setSelectedExpense(expense),
        handleRequestDelete,
        canDeleteExpense,
      ),
    [tUi, formatCurrency, handleRequestDelete, canDeleteExpense],
  );

  if (data.isPending && data.expenses.length === 0) {
    return <ManagerAccountsExpensesLoadingState />;
  }

  return (
    <div className="space-y-6" data-route-view={view} data-route-id={id}>
      {data.error && (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-semibold text-danger-text">{data.error}</span>
          <button
            type="button"
            onClick={() => void handleSyncExpenses()}
            className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {tErrors('RETRY')}
          </button>
        </div>
      )}

      <ManagerAccountsExpensesHeader
        recordsCount={searchedExpenses.length}
        isSyncing={isSyncing}
        onPrint={() => window.print()}
        onSync={() => void handleSyncExpenses()}
        onOpenAdd={() => setIsAddExpenseOpen(true)}
      />

      <ManagerAccountsExpensesSectionErrorBoundary sectionName="time_horizon" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAccountsExpensesTimeHorizonBar
          timeHorizon={filters.timeHorizon}
          setTimeHorizon={filters.setTimeHorizon}
          timeHorizonOptions={timeHorizonOptions}
          customStartDate={filters.customStartDate}
          setCustomStartDate={filters.setCustomStartDate}
          customEndDate={filters.customEndDate}
          setCustomEndDate={filters.setCustomEndDate}
        />
      </ManagerAccountsExpensesSectionErrorBoundary>

      <ManagerAccountsExpensesSectionErrorBoundary sectionName="summary_cards" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAccountsExpensesExpenseSummaryCards
          expenses={data.expenses}
          visibleExpenses={visible}
          isError={data.isError}
          formatCurrency={formatCurrency}
          labels={{
            totalExpenses: tUi('total_expenses'),
            thisMonth: timeHorizonLabel,
            entries: tUi('entries'),
            categories: tUi('categories'),
            cumulativeRecordedOutflow: tUi('cumulative_recorded_outflow'),
            pettyCashFloat: tUi('petty_cash_float'),
            counterDrawerCash: (count) => tUi('counter_drawer_cash', { count }),
            bankOwnerAccount: tUi('bank_owner_account'),
            directBankUpi: (count) => tUi('direct_bank_upi', { count }),
            pendingApprovalSummary: (amount, count) => tUi('pending_approval_summary', { amount, count }),
          }}
          timeHorizonLabel={timeHorizonLabel}
        />
      </ManagerAccountsExpensesSectionErrorBoundary>

      {data.isListTruncated && (
        <div role="status" className="rounded-xl border border-warning bg-warning-bg px-4 py-2.5 text-xs font-semibold text-warning-text">
          {tUi('truncated_ledger_notice', { shown: data.expenses.length, total: data.totalServerCount })}
        </div>
      )}

      <ManagerAccountsExpensesSectionErrorBoundary sectionName="filters" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAccountsExpensesExpenseCategoryFilter
          categories={data.categories}
          value={filters.catFilter}
          onChange={filters.setCatFilter}
          onViewCategories={() => setIsCategoryReviewOpen(true)}
          labels={{ filterByCategory: tUi('filter_by_category'), allCategories: tUi('all_categories'), viewCategories: tUi('view_categories'), moreCategories: tUi('more_categories') }}
        />
        <ManagerAccountsExpensesCategoryReview isOpen={isCategoryReviewOpen} categories={data.categories} categoryBudgets={data.categoryBudgets} onClose={() => setIsCategoryReviewOpen(false)} />
      </ManagerAccountsExpensesSectionErrorBoundary>

      <ManagerAccountsExpensesToolbar
        searchQuery={filters.searchQuery}
        setSearchQuery={filters.setSearchQuery}
        modeFilter={filters.modeFilter}
        setModeFilter={filters.setModeFilter}
        hasActiveFilters={filters.hasActiveFilters}
        onResetFilters={handleResetFilters}
        searchedCount={searchedExpenses.length}
        totalCount={data.expenses.length}
        timeHorizonLabel={timeHorizonLabel}
        onExportServerCsv={() =>
          void data.exportServerCsv({
            ...(filters.catFilter !== 'all' ? { category: filters.catFilter } : {}),
            ...(filters.modeFilter !== 'all' ? { mode: filters.modeFilter.toUpperCase() } : {}),
            ...(filters.debouncedSearchQuery.trim() ? { search: filters.debouncedSearchQuery.trim() } : {}),
            ...(filters.timeHorizon === 'custom' && filters.customStartDate ? { dateFrom: filters.customStartDate } : {}),
            ...(filters.timeHorizon === 'custom' && filters.customEndDate ? { dateTo: filters.customEndDate } : {}),
          })
        }
        isExportingCsv={data.isExportingCsv}
      />

      <ManagerAccountsExpensesSectionErrorBoundary sectionName="ledger" title={tErrors('SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <ManagerAccountsExpensesExpenseLedger
          emptyMessage={filters.hasActiveFilters ? tUi('no_expenses_for_criteria', { horizon: timeHorizonLabel }) : tUi('no_matching_expenses_found')}
          emptyDescription={filters.hasActiveFilters ? tUi('empty_filtered_hint') : tUi('empty_ledger_hint')}
          isFiltered={filters.hasActiveFilters}
          onResetFilters={handleResetFilters}
          rows={searchedExpenses}
          columnDefs={colDefs}
          onViewDetails={(expense) => setSelectedExpense(expense)}
          onRequestDelete={handleRequestDelete}
          canDeleteExpense={canDeleteExpense}
          formatCurrency={formatCurrency}
        />
      </ManagerAccountsExpensesSectionErrorBoundary>

      <ManagerAccountsExpensesAddExpenseModal isOpen={isAddExpenseOpen} isCreating={data.isCreating} categories={data.categories} onClose={() => setIsAddExpenseOpen(false)} onAddExpense={(expense) => data.addExpense(expense)} />
      <ManagerAccountsExpensesDetailsModal isOpen={Boolean(selectedExpense)} expense={selectedExpense} formatCurrency={formatCurrency} onClose={() => setSelectedExpense(null)} onRequestDelete={handleRequestDelete} canDeleteExpense={canDeleteExpense} />
      <ManagerAccountsExpensesDeleteConfirmModal expense={pendingDeleteExpense} isDeleting={data.isDeleting} formatCurrency={formatCurrency} onCancel={() => { if (!data.isDeleting) setPendingDeleteExpense(null); }} onConfirm={handleConfirmDelete} />
    </div>
  );
}
