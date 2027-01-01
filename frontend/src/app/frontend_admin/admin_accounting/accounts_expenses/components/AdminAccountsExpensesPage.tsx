'use client';

import { AdminAccountingDeleteConfirmationDialog } from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountingDeleteConfirmationDialog';
import AdminAccountsExpensesAddPage from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesAddPage';
import AdminAccountsExpensesApprovalModal from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesApprovalModal';
import AdminAccountsExpensesFilterSection, {
  type AdminAccountsExpensesCategoryFilter,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesFilterSection';
import AdminAccountsExpensesHeaderSection from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesHeaderSection';
import { AdminAccountsExpensesManageCategoriesModal } from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesManageCategoriesModal';
import AdminAccountsExpensesKpiSection from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesKpiSection';
import AdminAccountsExpensesRejectionModal from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesRejectionModal';
import AdminAccountsExpensesTableSection from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesTableSection';
import AdminAccountsExpenseVoucherModal from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpenseVoucherModal';
import { ADMIN_ACCOUNTS_EXPENSES_ROUTES } from '@/app/frontend_admin/admin_accounting/accounts_expenses/config/admin_accounts_expenses.url_config';
import { useAdminAccountsExpensesData } from '@/app/frontend_admin/admin_accounting/accounts_expenses/hooks/useAdminAccountsExpensesData';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import type {
  AdminAccountsExpensesRouteView,
  AdminAccountsExpensesStatusFilter,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import {
  type AdminExpenseTimeRange,
  filterAdminExpenses,
  resolveExpenseTimeRangeDates,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/adminAccountsExpensesFilter';
import {
  exportAdminExpensesCsv,
  exportAdminExpensesExcel,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/adminAccountsExpensesSpreadsheet';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

export { AdminAccountingDeleteConfirmationDialog };

const TIME_RANGE_LABEL_KEYS: Record<AdminExpenseTimeRange, string> = {
  all: 'RANGE_ALL_TIME',
  today: 'RANGE_TODAY',
  this_week: 'RANGE_THIS_WEEK',
  this_month: 'RANGE_THIS_MONTH',
  last_month: 'RANGE_LAST_MONTH',
  custom: 'RANGE_CUSTOM',
};

const VALID_TIME_RANGES = new Set<AdminExpenseTimeRange>(['all', 'today', 'this_week', 'this_month', 'last_month', 'custom']);
const VALID_STATUS_FILTERS = new Set<AdminAccountsExpensesStatusFilter>(['all', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED']);

export function AdminAccountsExpensesPage({ view = 'list' }: { view?: AdminAccountsExpensesRouteView }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');

  const rawCat = searchParams.get('category')?.trim();
  const initialCat: AdminAccountsExpensesCategoryFilter = rawCat ? rawCat : 'all';
  const rawStatus = searchParams.get('status') as AdminAccountsExpensesStatusFilter | null;
  const initialStatus: AdminAccountsExpensesStatusFilter = rawStatus && VALID_STATUS_FILTERS.has(rawStatus) ? rawStatus : 'all';
  const rawRange = searchParams.get('range') as AdminExpenseTimeRange | null;
  const initialRange: AdminExpenseTimeRange = rawRange && VALID_TIME_RANGES.has(rawRange) ? rawRange : 'all';

  const [catFilter, setCatFilter] = useState<AdminAccountsExpensesCategoryFilter>(initialCat);
  const [statusFilter, setStatusFilter] = useState<AdminAccountsExpensesStatusFilter>(initialStatus);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  const [pendingDelete, setPendingDelete] = useState<AdminAccountingExpense | null>(null);
  const [pendingApprove, setPendingApprove] = useState<AdminAccountingExpense | null>(null);
  const [pendingReject, setPendingReject] = useState<AdminAccountingExpense | null>(null);
  const [timeRange, setTimeRange] = useState<AdminExpenseTimeRange>(initialRange);
  const [customStartDate, setCustomStartDate] = useState(searchParams.get('from') ?? '');
  const [customEndDate, setCustomEndDate] = useState(searchParams.get('to') ?? '');
  const [viewingVoucher, setViewingVoucher] = useState<AdminAccountingExpense | null>(null);
  const searchParamsStr = searchParams.toString();
  const prevSearchParamsRef = useRef(searchParamsStr);

  useEffect(() => {
    if (prevSearchParamsRef.current === searchParamsStr) return;
    prevSearchParamsRef.current = searchParamsStr;
    const rc = searchParams.get('category')?.trim();
    setCatFilter(rc ? rc : 'all');
    const rs = searchParams.get('status') as AdminAccountsExpensesStatusFilter | null;
    setStatusFilter(rs && VALID_STATUS_FILTERS.has(rs) ? rs : 'all');
    const rr = searchParams.get('range') as AdminExpenseTimeRange | null;
    setTimeRange(rr && VALID_TIME_RANGES.has(rr) ? rr : 'all');
    const rq = searchParams.get('q') ?? '';
    setSearchQuery(rq);
    setDebouncedSearch(rq);
    setCustomStartDate(searchParams.get('from') ?? '');
    setCustomEndDate(searchParams.get('to') ?? '');
  }, [searchParamsStr, searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams.toString());
    if (catFilter !== 'all') next.set('category', catFilter); else next.delete('category');
    if (statusFilter !== 'all') next.set('status', statusFilter); else next.delete('status');
    if (timeRange !== 'all') next.set('range', timeRange); else next.delete('range');
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim()); else next.delete('q');
    if (timeRange === 'custom' && customStartDate) next.set('from', customStartDate); else next.delete('from');
    if (timeRange === 'custom' && customEndDate) next.set('to', customEndDate); else next.delete('to');
    const nextStr = next.toString();
    const curStr = searchParams.toString();
    if (nextStr !== curStr) {
      prevSearchParamsRef.current = nextStr;
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
    }
  }, [catFilter, statusFilter, timeRange, debouncedSearch, customStartDate, customEndDate, pathname, router, searchParams]);

  const serverDateRange = useMemo(
    () => resolveExpenseTimeRangeDates(timeRange, customStartDate, customEndDate),
    [timeRange, customStartDate, customEndDate],
  );

  const {
    expenses, summaryExpenses, isFiltered, droppedRowCount,
    categories, addCategoryOptions, filterCategoryOptions, categoryColorsByName,
    isLoading, isError, errorMessage, refetch, selectedBranch, isAllBranches,
    isApprovingOrRejecting, handleAddExpense, handleDelete, handleApproveExpense, handleRejectExpense,
  } = useAdminAccountsExpensesData({
    status: statusFilter,
    category: catFilter,
    search: debouncedSearch,
    startDate: serverDateRange.startDate,
    endDate: serverDateRange.endDate,
  });

  const visibleExpenses = useMemo(
    () => filterAdminExpenses(expenses, { isAllBranches, selectedBranch, catFilter, statusFilter, searchQuery: debouncedSearch, timeRange, customStartDate, customEndDate }),
    [expenses, isAllBranches, selectedBranch, catFilter, statusFilter, debouncedSearch, timeRange, customStartDate, customEndDate]
  );

  const timeRangeLabel = useMemo(() => t(TIME_RANGE_LABEL_KEYS[timeRange]), [t, timeRange]);

  if (view === 'add') {
    const branchCurrency = summaryExpenses.find((e) => !selectedBranch?.id || e.branchId === selectedBranch.id)?.currency ?? summaryExpenses[0]?.currency ?? 'INR';
    return (
      <AdminAccountsExpensesAddPage
        categoryOptions={addCategoryOptions}
        defaultCurrency={branchCurrency}
        onSaveExpense={handleAddExpense}
        onCancel={() => router.push(ADMIN_ACCOUNTS_EXPENSES_ROUTES.route)}
      />
    );
  }

  const pendingCount = summaryExpenses.filter((e) => e.status === 'PENDING_APPROVAL').length;
  const excelSuccessToast = typeof t.has === 'function' && t.has('EXCEL_CSV_TOAST')
    ? t('EXCEL_CSV_TOAST', { count: visibleExpenses.length })
    : undefined;

  return (
    <div className="space-y-6 pb-10">
      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage || t('LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('RETRY')}</span>
          </button>
        </div>
      )}

      <AdminAccountsExpensesHeaderSection
        onAddExpense={() => router.push(ADMIN_ACCOUNTS_EXPENSES_ROUTES.create)}
        canMutate={true}
        manageCategoriesSlot={
          <AdminAccountsExpensesManageCategoriesModal
            categories={categories}
            defaultCurrency={summaryExpenses[0]?.currency ?? 'INR'}
          />
        }
      />

      {droppedRowCount > 0 && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-warning bg-warning-bg px-4 py-2.5 text-xs text-warning-text">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {typeof t.has === 'function' && t.has('DROPPED_ROWS_WARNING')
              ? t('DROPPED_ROWS_WARNING', { count: droppedRowCount })
              : `${droppedRowCount} expense record(s) could not be displayed due to invalid data format.`}
          </span>
        </div>
      )}

      {isLoading && expenses.length === 0 ? (
        <div role="status" aria-label={t('LOADING_ARIA')} className="space-y-4">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'].map((slot) => (
              <div key={slot} className="h-32 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
            ))}
          </div>
          <div className="h-64 w-full rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
        </div>
      ) : (
        <>
          <AdminAccountsExpensesKpiSection expenses={summaryExpenses} visibleExpenses={visibleExpenses} timeRangeLabel={timeRangeLabel} isFiltered={isFiltered} />
          <AdminAccountsExpensesFilterSection
            value={catFilter}
            categoryOptions={filterCategoryOptions}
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
            onExportExcel={() => exportAdminExpensesExcel(visibleExpenses, excelSuccessToast)}
          />
          <AdminAccountsExpensesTableSection
            expenses={visibleExpenses}
            categoryColorsByName={categoryColorsByName}
            onRequestDelete={setPendingDelete}
            onRequestApprove={setPendingApprove}
            onRequestReject={setPendingReject}
            onViewVoucher={setViewingVoucher}
            canMutate={true}
          />
        </>
      )}
      <AdminAccountingDeleteConfirmationDialog
        open={pendingDelete !== null}
        title={t('DELETE_TITLE')}
        description={pendingDelete ? t('DELETE_DESCRIPTION', { description: pendingDelete.description }) : ''}
        confirmLabel={t('DELETE')}
        cancelLabel={t('CANCEL')}
        isSubmitting={isApprovingOrRejecting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => { if (pendingDelete) void handleDelete(pendingDelete.id).then((ok) => { if (ok) setPendingDelete(null); }); }}
      />
      <AdminAccountsExpensesApprovalModal expense={pendingApprove} open={pendingApprove !== null} isSubmitting={isApprovingOrRejecting} onConfirm={(id) => { void handleApproveExpense(id, () => setPendingApprove(null)); }} onCancel={() => setPendingApprove(null)} />
      <AdminAccountsExpensesRejectionModal expense={pendingReject} open={pendingReject !== null} isSubmitting={isApprovingOrRejecting} onConfirm={(id, reason) => { void handleRejectExpense(id, reason, () => setPendingReject(null)); }} onCancel={() => setPendingReject(null)} />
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
