'use client';
// RESPONSIBILITY: Main container for Admin Finance Security Deposits Ledger.

import { AdminFinanceSecurityDepositsDeductionModal } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsDeductionModal';
import { AdminFinanceSecurityDepositsKpis } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsKpis';
import { AdminFinanceSecurityDepositsRefundModal } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsRefundModal';
import { AdminFinanceSecurityDepositsTable } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsTable';
import { AdminFinanceSecurityDepositsTimeHorizonBar } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsTimeHorizonBar';
import { useAdminFinanceSecurityDepositsData } from '@/app/frontend_admin/admin_finance/finance_security_deposits/hooks/useAdminFinanceSecurityDepositsData';
import type {
  AdminDepositsTimeHorizon,
  AdminFinanceSecurityDeposit,
  DepositSortField,
  SecurityDepositStatus,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import {
  exportSecurityDepositsCsv,
  filterAndSortSecurityDeposits,
  filterDepositsByTimeHorizon,
  getTimeHorizonLabel,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/adminFinanceSecurityDepositsExports';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { AlertCircle, Download, Printer, RefreshCw, RotateCcw, Search, ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';

function isValidStatus(val: string | null): val is 'all' | SecurityDepositStatus {
  return val === 'all' || val === 'held' || val === 'refunded' || val === 'forfeited';
}

function isValidHorizon(val: string | null): val is AdminDepositsTimeHorizon {
  return val === 'all' || val === 'today' || val === 'this_week' || val === 'this_month' || val === 'custom';
}

export function AdminFinanceSecurityDepositsPage() {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();

  const { depositsList, isLoading, isError, refetch, confirmRefund, confirmDeduction } =
    useAdminFinanceSecurityDepositsData(selectedBranchId, selectedBranch?.name);

  const [searchQuery, setSearchQuery] = useState(() => searchParams?.get('q') ?? '');
  const initialStatus = searchParams?.get('status') ?? null;
  const [statusFilter, setStatusFilter] = useState<'all' | SecurityDepositStatus>(
    isValidStatus(initialStatus) ? initialStatus : 'all',
  );
  const initialHorizon = searchParams?.get('horizon') ?? null;
  const [timeHorizon, setTimeHorizon] = useState<AdminDepositsTimeHorizon>(
    isValidHorizon(initialHorizon) ? initialHorizon : 'all',
  );
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const [page, setPage] = useState(() => {
    const raw = Number(searchParams?.get('page') ?? '0');
    return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0;
  });
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<DepositSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const [refundTarget, setRefundTarget] = useState<AdminFinanceSecurityDeposit | null>(null);
  const [refundMode, setRefundMode] = useState<'cash' | 'upi' | 'bank'>('upi');
  const [refundRef, setRefundRef] = useState('');
  const [deductionTarget, setDeductionTarget] = useState<AdminFinanceSecurityDeposit | null>(null);
  const [deductionAmount, setDeductionAmount] = useState('150');
  const [deductionReason, setDeductionReason] = useState('Locker Key Lost');

  const syncUrlParams = useCallback(
    (next: { q?: string; status?: 'all' | SecurityDepositStatus; horizon?: AdminDepositsTimeHorizon; page?: number }) => {
      if (!pathname || !router?.replace) return;
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      const qVal = next.q !== undefined ? next.q : searchQuery;
      const sVal = next.status !== undefined ? next.status : statusFilter;
      const hVal = next.horizon !== undefined ? next.horizon : timeHorizon;
      const pVal = next.page !== undefined ? next.page : page;

      if (qVal.trim()) params.set('q', qVal);
      else params.delete('q');
      if (sVal !== 'all') params.set('status', sVal);
      else params.delete('status');
      if (hVal !== 'all') params.set('horizon', hVal);
      else params.delete('horizon');
      if (pVal > 0) params.set('page', String(pVal));
      else params.delete('page');

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, searchQuery, statusFilter, timeHorizon, page],
  );

  const timeFilteredDeposits = useMemo(
    () => filterDepositsByTimeHorizon(depositsList, timeHorizon, customStartDate, customEndDate),
    [depositsList, timeHorizon, customStartDate, customEndDate],
  );
  const timeHorizonLabel = useMemo(
    () => getTimeHorizonLabel(timeHorizon, customStartDate, customEndDate),
    [timeHorizon, customStartDate, customEndDate],
  );
  const { filtered, sortedRows } = useMemo(
    () =>
      filterAndSortSecurityDeposits(timeFilteredDeposits, {
        isAllBranches,
        selectedBranch,
        statusFilter,
        searchQuery,
        sortField,
        sortDirection,
      }),
    [timeFilteredDeposits, isAllBranches, selectedBranch, statusFilter, searchQuery, sortField, sortDirection],
  );

  const hasActiveFilters = Boolean(searchQuery.trim() !== '' || statusFilter !== 'all' || timeHorizon !== 'all');
  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTimeHorizon('all');
    setCustomStartDate('');
    setCustomEndDate('');
    setPage(0);
    syncUrlParams({ q: '', status: 'all', horizon: 'all', page: 0 });
  };

  const toggleSort = (field: DepositSortField) => {
    setPage(0);
    syncUrlParams({ page: 0 });
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const handleConfirmRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    confirmRefund(refundTarget, refundMode, () => {
      setRefundTarget(null);
      setRefundRef('');
    });
  };

  const handleConfirmDeduction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deductionTarget) return;
    confirmDeduction(deductionTarget, deductionAmount, deductionReason, () => {
      setDeductionTarget(null);
    });
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
    toast.success(t('PRINT_SUCCESS'), { id: 'security-deposits-print' });
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">{t('TITLE')}</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
              <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" />
              {t('ACTIVE_DESK_BADGE')}
            </span>
          </div>
          <p className="text-sm text-text-secondary mt-1">{t('SUBTITLE')}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              exportSecurityDepositsCsv(sortedRows);
              toast.success(t('CSV_SUCCESS'), { id: 'security-deposits-csv' });
            }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-border-focus text-text-secondary hover:text-text-primary border border-border shadow-card cursor-pointer motion-safe:transition-all motion-safe:active:scale-95 flex-1 sm:flex-initial"
            title={t('EXPORT_CSV')}
          >
            <Download size={14} className="text-text-secondary" aria-hidden="true" />
            <span>{t('EXPORT_CSV')}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-border-focus text-text-secondary hover:text-text-primary border border-border shadow-card cursor-pointer motion-safe:transition-all motion-safe:active:scale-95 flex-1 sm:flex-initial"
            title={t('PRINT_REPORT')}
          >
            <Printer size={14} className="text-text-secondary" aria-hidden="true" />
            <span>{t('PRINT_REPORT')}</span>
          </button>
        </div>
      </div>

      {isError ? (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>{t('LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-bold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{t('RETRY_BUTTON')}</span>
          </button>
        </div>
      ) : null}

      <AdminFinanceSecurityDepositsTimeHorizonBar
        timeHorizon={timeHorizon}
        onChangeTimeHorizon={(h) => {
          setTimeHorizon(h);
          setPage(0);
          syncUrlParams({ horizon: h, page: 0 });
        }}
        customStartDate={customStartDate}
        onCustomStartDateChange={setCustomStartDate}
        customEndDate={customEndDate}
        onCustomEndDateChange={setCustomEndDate}
        activeCount={filtered.length}
      />

      {isLoading ? (
        <div role="status" aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <span className="sr-only">{t('LOADING_LABEL')}</span>
          {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'].map((slot) => (
            <div key={slot} className="min-h-32 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
          ))}
        </div>
      ) : (
        <AdminFinanceSecurityDepositsKpis deposits={timeFilteredDeposits} timeHorizonLabel={timeHorizonLabel} />
      )}

      <div className="rounded-2xl border border-border bg-card shadow-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <ShieldCheck size={18} className="text-primary" aria-hidden="true" />
              <h2 className="text-xl font-bold text-text-primary tracking-tight">{t('RECORDS_TITLE')}</h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary border border-border-focus">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                {t('DEPOSITS_FOUND', { count: filtered.length })}
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-1">{t('RECORDS_SUBTITLE')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input
              maxLength={100}
              type="text"
              aria-label={t('SEARCH_PLACEHOLDER')}
              value={searchQuery}
              onChange={(e) => {
                const nextQ = e.target.value;
                setSearchQuery(nextQ);
                setPage(0);
                syncUrlParams({ q: nextQ, page: 0 });
              }}
              placeholder={t('SEARCH_PLACEHOLDER')}
              className="w-full min-h-11 pl-9 pr-10 py-2 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label={t('RESET_FILTERS')}
                onClick={() => {
                  setSearchQuery('');
                  setPage(0);
                  syncUrlParams({ q: '', page: 0 });
                }}
                className="inline-flex min-h-11 min-w-11 items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <select
            aria-label={t('COL_STATUS')}
            value={statusFilter}
            onChange={(e) => {
              const nextStatus = e.target.value as 'all' | SecurityDepositStatus;
              setStatusFilter(nextStatus);
              setPage(0);
              syncUrlParams({ status: nextStatus, page: 0 });
            }}
            className="min-h-11 px-3 py-2 rounded-xl text-xs border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          >
            <option value="all">{t('ALL_STATUS')}</option>
            <option value="held">{t('STATUS_HELD')}</option>
            <option value="refunded">{t('STATUS_REFUNDED')}</option>
            <option value="forfeited">{t('STATUS_FORFEITED')}</option>
          </select>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-danger-text bg-danger-bg hover:opacity-90 border border-danger cursor-pointer motion-safe:transition-opacity"
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>{t('RESET_FILTERS')}</span>
            </button>
          ) : null}
        </div>

        <AdminFinanceSecurityDepositsTable
          filtered={filtered}
          paginated={paginated}
          sortField={sortField}
          sortDirection={sortDirection}
          onToggleSort={toggleSort}
          onOpenRefund={(d) => {
            setRefundTarget(d);
            setRefundRef('');
          }}
          onOpenDeduct={(d) => {
            setDeductionTarget(d);
            setDeductionAmount('150');
            setDeductionReason('Locker Key Lost');
          }}
          startItem={startItem}
          endItem={endItem}
          totalRows={totalRows}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPage(0);
            syncUrlParams({ page: 0 });
          }}
          effectivePage={effectivePage}
          pageCount={pageCount}
          onPrevPage={() => {
            const nextPage = Math.max(0, effectivePage - 1);
            setPage(nextPage);
            syncUrlParams({ page: nextPage });
          }}
          onNextPage={() => {
            const nextPage = Math.min(pageCount - 1, effectivePage + 1);
            setPage(nextPage);
            syncUrlParams({ page: nextPage });
          }}
          labels={{
            student: t('COL_STUDENT'),
            seatBranch: t('COL_SEAT_BRANCH'),
            deposit: t('COL_DEPOSIT'),
            status: t('COL_STATUS'),
            collectedBy: t('COL_COLLECTED_BY'),
            collectedDate: t('COL_COLLECTED_DATE'),
            deduction: t('COL_DEDUCTION'),
            refundedDate: t('COL_REFUNDED_DATE'),
            actions: t('COL_ACTIONS'),
            noDeposits: t('NO_RECORDS'),
          }}
        />
      </div>

      <AdminFinanceSecurityDepositsRefundModal
        refundTarget={refundTarget}
        onClose={() => setRefundTarget(null)}
        refundMode={refundMode}
        onRefundModeChange={setRefundMode}
        refundRef={refundRef}
        onRefundRefChange={setRefundRef}
        onConfirmRefund={handleConfirmRefund}
      />
      <AdminFinanceSecurityDepositsDeductionModal
        deductionTarget={deductionTarget}
        onClose={() => setDeductionTarget(null)}
        deductionReason={deductionReason}
        onDeductionReasonChange={setDeductionReason}
        deductionAmount={deductionAmount}
        onDeductionAmountChange={setDeductionAmount}
        onConfirmDeduction={handleConfirmDeduction}
      />
    </div>
  );
}
export default AdminFinanceSecurityDepositsPage;
