'use client';
// RESPONSIBILITY: Main container for Admin Finance Security Deposits Ledger.

import { AdminFinanceSecurityDepositsCollectModal } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsCollectModal';
import { AdminFinanceSecurityDepositsDeductionModal } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsDeductionModal';
import { AdminFinanceSecurityDepositsFilterBar } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsFilterBar';
import { AdminFinanceSecurityDepositsKpis } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsKpis';
import { AdminFinanceSecurityDepositsRefundModal } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsRefundModal';
import { AdminFinanceSecurityDepositsTable } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsTable';
import { AdminFinanceSecurityDepositsTimeHorizonBar } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsTimeHorizonBar';
import { useAdminFinanceSecurityDepositsData } from '@/app/frontend_admin/admin_finance/finance_security_deposits/hooks/useAdminFinanceSecurityDepositsData';
import type { AdminDepositsTimeHorizon, AdminFinanceSecurityDeposit, DepositSortField, SecurityDepositStatus } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import {
  computeSecurityDepositTimeWindowBounds,
  exportSecurityDepositsCsv,
  filterAndSortSecurityDeposits,
  filterDepositsByTimeHorizon,
  getTimeHorizonLabel,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/adminFinanceSecurityDepositsExports';
import { resolveAdminFinanceSecurityDepositsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/resolveAdminFinanceSecurityDepositsErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { AlertCircle, Download, Plus, Printer, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';

const isValidStatus = (val: string | null): val is 'all' | SecurityDepositStatus =>
  val === 'all' || val === 'held' || val === 'refunded' || val === 'forfeited';

const isValidHorizon = (val: string | null): val is AdminDepositsTimeHorizon =>
  val === 'all' || val === 'today' || val === 'this_week' || val === 'this_month' || val === 'custom';

export function AdminFinanceSecurityDepositsPage() {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedBranch, selectedBranchId, isAllBranches, branches } = useAdminBranch();
  const [collectOpen, setCollectOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState(() => searchParams?.get('q') ?? '');
  const initialStatus = searchParams?.get('status') ?? null;
  const [statusFilter, setStatusFilter] = useState<'all' | SecurityDepositStatus>(isValidStatus(initialStatus) ? initialStatus : 'all');
  const initialHorizon = searchParams?.get('horizon') ?? null;
  const [timeHorizon, setTimeHorizon] = useState<AdminDepositsTimeHorizon>(isValidHorizon(initialHorizon) ? initialHorizon : 'all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const dateWindow = useMemo(
    () => computeSecurityDepositTimeWindowBounds(timeHorizon, customStartDate, customEndDate),
    [timeHorizon, customStartDate, customEndDate],
  );
  const { depositsList, isLoading, isError, error, refetch, confirmRefund, confirmDeduction } = useAdminFinanceSecurityDepositsData(
    selectedBranchId,
    selectedBranch?.name,
    { dateFrom: dateWindow.dateFrom, dateTo: dateWindow.dateTo, limit: 100 },
  );
  const [page, setPage] = useState(() => { const raw = Number(searchParams?.get('page') ?? '0'); return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0; });
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<DepositSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [refundTarget, setRefundTarget] = useState<AdminFinanceSecurityDeposit | null>(null);
  const [refundMode, setRefundMode] = useState<'cash' | 'upi' | 'bank'>('upi');
  const [refundRef, setRefundRef] = useState('');
  const [deductionTarget, setDeductionTarget] = useState<AdminFinanceSecurityDeposit | null>(null);
  const [deductionAmount, setDeductionAmount] = useState('');
  const [deductionReason, setDeductionReason] = useState('Locker Key Lost');

  const syncUrlParams = useCallback(
    (next: { q?: string; status?: 'all' | SecurityDepositStatus; horizon?: AdminDepositsTimeHorizon; page?: number }) => {
      if (!pathname || !router?.replace) return;
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      const qVal = next.q !== undefined ? next.q : searchQuery;
      const sVal = next.status !== undefined ? next.status : statusFilter;
      const hVal = next.horizon !== undefined ? next.horizon : timeHorizon;
      const pVal = next.page !== undefined ? next.page : page;
      if (qVal.trim()) params.set('q', qVal); else params.delete('q');
      if (sVal !== 'all') params.set('status', sVal); else params.delete('status');
      if (hVal !== 'all') params.set('horizon', hVal); else params.delete('horizon');
      if (pVal > 0) params.set('page', String(pVal)); else params.delete('page');
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, searchQuery, statusFilter, timeHorizon, page],
  );

  const timeFilteredDeposits = useMemo(() => filterDepositsByTimeHorizon(depositsList, timeHorizon, customStartDate, customEndDate), [depositsList, timeHorizon, customStartDate, customEndDate]);
  const timeHorizonLabel = useMemo(() => getTimeHorizonLabel(timeHorizon, customStartDate, customEndDate), [timeHorizon, customStartDate, customEndDate]);
  const { filtered, sortedRows } = useMemo(
    () => filterAndSortSecurityDeposits(timeFilteredDeposits, { isAllBranches, selectedBranch, statusFilter, searchQuery, sortField, sortDirection }),
    [timeFilteredDeposits, isAllBranches, selectedBranch, statusFilter, searchQuery, sortField, sortDirection],
  );

  const hasActiveFilters = Boolean(searchQuery.trim() !== '' || statusFilter !== 'all' || timeHorizon !== 'all');
  const resetFilters = () => { setSearchQuery(''); setStatusFilter('all'); setTimeHorizon('all'); setCustomStartDate(''); setCustomEndDate(''); setPage(0); syncUrlParams({ q: '', status: 'all', horizon: 'all', page: 0 }); };
  const toggleSort = (field: DepositSortField) => {
    setPage(0); syncUrlParams({ page: 0 });
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">{t('TITLE')}</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success"><span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" />{t('ACTIVE_DESK_BADGE')}</span>
          </div>
          <p className="text-sm text-text-secondary mt-1">{t('SUBTITLE')}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <button type="button" data-testid="admin-finance-deposits-collect-btn" onClick={() => setCollectOpen(true)} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-primary text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer flex-1 sm:flex-initial">
            <Plus size={14} aria-hidden="true" /><span>{typeof t.has === 'function' && t.has('COLLECT_DEPOSIT_BTN') ? t('COLLECT_DEPOSIT_BTN') : 'Collect Deposit'}</span>
          </button>
          <button type="button" onClick={() => exportSecurityDepositsCsv(sortedRows, t('CSV_SUCCESS'))} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-border-focus text-text-secondary hover:text-text-primary border border-border shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-all motion-safe:active:scale-95 flex-1 sm:flex-initial" title={t('EXPORT_CSV')}>
            <Download size={14} className="text-text-secondary" aria-hidden="true" /><span>{t('EXPORT_CSV')}</span>
          </button>
          <button type="button" onClick={() => { if (typeof window !== 'undefined') window.print(); }} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-border-focus text-text-secondary hover:text-text-primary border border-border shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-all motion-safe:active:scale-95 flex-1 sm:flex-initial" title={t('PRINT_REPORT')}>
            <Printer size={14} className="text-text-secondary" aria-hidden="true" /><span>{t('PRINT_REPORT')}</span>
          </button>
        </div>
      </div>

      {isError ? (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>
              {resolveAdminFinanceSecurityDepositsErrorMessage(error, {
                network: t('ERROR_NETWORK'),
                timeout: t('ERROR_TIMEOUT'),
                generic: t('LOAD_FAILED'),
              })}
            </span>
          </div>
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-bold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0">
            <RefreshCw size={14} aria-hidden="true" /><span>{t('RETRY_BUTTON')}</span>
          </button>
        </div>
      ) : null}

      <AdminFinanceSecurityDepositsTimeHorizonBar timeHorizon={timeHorizon} onChangeTimeHorizon={(h) => { setTimeHorizon(h); setPage(0); syncUrlParams({ horizon: h, page: 0 }); }} customStartDate={customStartDate} onCustomStartDateChange={setCustomStartDate} customEndDate={customEndDate} onCustomEndDateChange={setCustomEndDate} activeCount={filtered.length} />

      {isLoading ? (
        <div role="status" aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <span className="sr-only">{t('LOADING_LABEL')}</span>
          {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'].map((slot) => <div key={slot} className="min-h-32 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />)}
        </div>
      ) : <AdminFinanceSecurityDepositsKpis deposits={timeFilteredDeposits} timeHorizonLabel={timeHorizonLabel} />}

      <AdminFinanceSecurityDepositsFilterBar
        filteredCount={filtered.length}
        searchQuery={searchQuery}
        statusFilter={statusFilter}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={(nextQ) => { setSearchQuery(nextQ); setPage(0); syncUrlParams({ q: nextQ, page: 0 }); }}
        onStatusChange={(nextStatus) => { setStatusFilter(nextStatus); setPage(0); syncUrlParams({ status: nextStatus, page: 0 }); }}
        onResetFilters={resetFilters}
      >
        <AdminFinanceSecurityDepositsTable
          filtered={filtered}
          paginated={paginated}
          sortField={sortField}
          sortDirection={sortDirection}
          onToggleSort={toggleSort}
          onOpenRefund={(d) => { setRefundTarget(d); setRefundRef(''); }}
          onOpenDeduct={(d) => {
            setDeductionTarget(d);
            setDeductionAmount(d.lostKeyFeeMinor != null && d.lostKeyFeeMinor > 0 ? String(d.lostKeyFeeMinor) : '');
            setDeductionReason('Locker Key Lost');
          }}
          startItem={totalRows === 0 ? 0 : effectivePage * pageSize + 1}
          endItem={Math.min((effectivePage + 1) * pageSize, totalRows)}
          totalRows={totalRows}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => { setPageSize(newSize); setPage(0); syncUrlParams({ page: 0 }); }}
          effectivePage={effectivePage}
          pageCount={pageCount}
          onPrevPage={() => { const nextPage = Math.max(0, effectivePage - 1); setPage(nextPage); syncUrlParams({ page: nextPage }); }}
          onNextPage={() => { const nextPage = Math.min(pageCount - 1, effectivePage + 1); setPage(nextPage); syncUrlParams({ page: nextPage }); }}
          labels={{
            student: t('COL_STUDENT'), seatBranch: t('COL_SEAT_BRANCH'), deposit: t('COL_DEPOSIT'), status: t('COL_STATUS'), collectedBy: t('COL_COLLECTED_BY'),
            collectedDate: t('COL_COLLECTED_DATE'), deduction: t('COL_DEDUCTION'), refundedDate: t('COL_REFUNDED_DATE'), actions: t('COL_ACTIONS'), noDeposits: t('NO_RECORDS'),
          }}
        />
      </AdminFinanceSecurityDepositsFilterBar>

      <AdminFinanceSecurityDepositsRefundModal key={`refund-${refundTarget?.id ?? 'none'}`} refundTarget={refundTarget} onClose={() => setRefundTarget(null)} refundMode={refundMode} onRefundModeChange={setRefundMode} refundRef={refundRef} onRefundRefChange={setRefundRef} onConfirmRefund={(e) => { e.preventDefault(); if (refundTarget) confirmRefund(refundTarget, refundMode, () => { setRefundTarget(null); setRefundRef(''); }, refundRef); }} />
      <AdminFinanceSecurityDepositsDeductionModal key={`deduction-${deductionTarget?.id ?? 'none'}`} deductionTarget={deductionTarget} onClose={() => setDeductionTarget(null)} deductionReason={deductionReason} onDeductionReasonChange={setDeductionReason} deductionAmount={deductionAmount} onDeductionAmountChange={setDeductionAmount} onConfirmDeduction={(e) => { e.preventDefault(); if (deductionTarget) confirmDeduction(deductionTarget, deductionAmount, deductionReason, () => setDeductionTarget(null)); }} />
      <AdminFinanceSecurityDepositsCollectModal isOpen={collectOpen} defaultBranchId={selectedBranchId} branches={branches} onClose={() => setCollectOpen(false)} onSuccess={() => void refetch()} />
    </div>
  );
}
export default AdminFinanceSecurityDepositsPage;
