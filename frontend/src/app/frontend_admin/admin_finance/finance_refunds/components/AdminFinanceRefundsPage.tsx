'use client';
// RESPONSIBILITY: AdminFinanceRefundsPage component owned by admin_finance; responsibility folder: components.

import { AdminFinanceRefundCreateButton } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundCreateButton';
import { AdminFinanceRefundDetailModal } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundDetailModal';
import { AdminFinanceRefundDisburseModal, type RefundDisbursementPayload } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundDisburseModal';
import { AdminFinanceRefundsKpiGrid } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundsKpiGrid';
import { AdminFinanceRefundsTable } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundsTable';
import { AdminFinanceRefundsTimeHorizonBar, type AdminFinanceRefundsTimeHorizon } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundsTimeHorizonBar';
import { useAdminFinanceRefundMutations } from '@/app/frontend_admin/admin_finance/finance_refunds/hooks/useAdminFinanceRefundMutations';
import useAdminFinanceRefundsQuery from '@/app/frontend_admin/admin_finance/finance_refunds/hooks/useAdminFinanceRefundsQuery';
import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import {
  computeRefundTimeWindowBounds,
  resolveRefundMajorAmount,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsFormat';
import {
  exportAdminFinanceRefundsCsv,
  exportAdminFinanceRefundsExcel,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsCsvExcel';
import {
  filterRefundsByScope,
  mapAdminFinanceRefund,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsScope';
import { resolveAdminFinanceRefundsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/resolveAdminFinanceRefundsErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { Download, FileSpreadsheet, RotateCcw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

export function AdminFinanceRefundsPage() {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const { selectedBranchId, selectedBranch, isAllBranches } = useAdminBranch();
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | AdminFinanceRefund['status']>(
    'statusFilter',
    'all',
    { validValues: ['all', 'pending', 'approved', 'rejected', 'processed'] }
  );
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('search', '');
  const [detailModalRefund, setDetailModalRefund] = useState<AdminFinanceRefund | null>(null);
  const [disburseModalRefund, setDisburseModalRefund] = useState<AdminFinanceRefund | null>(null);

  const [timeRange, setTimeRange] = useAdminApplicationInfrastructureUrlQueryState<AdminFinanceRefundsTimeHorizon>(
    'timeRange',
    'all',
    { validValues: ['all', 'today', 'this_week', 'this_month', 'custom'] },
  );
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const timeRangeLabel = useMemo(() => {
    switch (timeRange) {
      case 'today': return t('RANGE_TODAY');
      case 'this_week': return t('RANGE_THIS_WEEK');
      case 'this_month': return t('RANGE_THIS_MONTH');
      case 'custom': return t('RANGE_CUSTOM');
      default: return t('RANGE_ALL');
    }
  }, [t, timeRange]);

  const dateWindow = useMemo(
    () => computeRefundTimeWindowBounds(timeRange, customStartDate, customEndDate),
    [timeRange, customStartDate, customEndDate],
  );

  const refundsQuery = useAdminFinanceRefundsQuery({
    branchId: selectedBranchId,
    dateFrom: dateWindow.dateFrom,
    dateTo: dateWindow.dateTo,
  });
  const {
    statusOverrides,
    refundDetailsOverrides,
    handleApproveRefund,
    handleRejectRefund,
    handleConfirmDisburse: mutateConfirmDisburse,
  } = useAdminFinanceRefundMutations();
  const rawRefundsData = useMemo(() => refundsQuery.data ?? [], [refundsQuery.data]);

  const rawRefunds = useMemo(() => rawRefundsData.map(mapAdminFinanceRefund), [rawRefundsData]);
  const allRefunds = useMemo(
    () =>
      rawRefunds.map((refund) => {
        const idStr = String(refund.id);
        return {
          ...refund,
          ...(statusOverrides[idStr] ? { status: statusOverrides[idStr] } : {}),
          ...(refundDetailsOverrides[idStr] ?? {}),
        };
      }),
    [rawRefunds, statusOverrides, refundDetailsOverrides]
  );

  const isPending = refundsQuery.isPending && !rawRefundsData.length;
  const loadError = refundsQuery.isError
    ? resolveAdminFinanceRefundsErrorMessage(refundsQuery.error, {
        network: t('REFUND_ERROR_NETWORK'),
        timeout: t('REFUND_ERROR_TIMEOUT'),
        generic: t('REFUND_LOAD_ERROR'),
      })
    : null;

  const { timeFiltered: timeFilteredRefunds, filtered } = useMemo(
    () =>
      filterRefundsByScope(allRefunds, {
        selectedBranchId,
        selectedBranch,
        isAllBranches,
        timeRange,
        customStartDate,
        customEndDate,
        statusFilter,
        search,
      }),
    [allRefunds, selectedBranchId, selectedBranch, isAllBranches, timeRange, customStartDate, customEndDate, statusFilter, search]
  );

  const activeCurrencyCode = useMemo(
    () => timeFilteredRefunds.find((refund) => refund.currencyCode)?.currencyCode ?? 'INR',
    [timeFilteredRefunds],
  );

  const totalRefunded = useMemo(
    () =>
      timeFilteredRefunds
        .filter((refund) => refund.status === 'processed' && (refund.currencyCode ?? activeCurrencyCode) === activeCurrencyCode)
        .reduce(
          (sum, refund) =>
            sum + resolveRefundMajorAmount(refund.netRefund, refund.currencyCode ?? activeCurrencyCode, refund.amountUnit ?? 'major'),
          0,
        ),
    [timeFilteredRefunds, activeCurrencyCode]
  );
  const pendingCount = useMemo(() => timeFilteredRefunds.filter((r) => r.status === 'pending').length, [timeFilteredRefunds]);
  const approvedCount = useMemo(() => timeFilteredRefunds.filter((r) => r.status === 'approved').length, [timeFilteredRefunds]);
  const rejectedCount = useMemo(() => timeFilteredRefunds.filter((r) => r.status === 'rejected').length, [timeFilteredRefunds]);

  const handleConfirmDisburse = (refundId: string | number, payload: RefundDisbursementPayload) => {
    const idStr = String(refundId);
    mutateConfirmDisburse(refundId, payload, () => {
      setDisburseModalRefund(null);
      const target = allRefunds.find((r) => String(r.id) === idStr);
      if (target) {
        setDetailModalRefund({
          ...target,
          status: 'processed',
          paymentMethod: payload.paymentMethod,
          transactionUtr: payload.transactionUtr,
          beneficiaryAccount: payload.beneficiaryAccount,
          receiptNumber: payload.receiptNumber,
          disbursedAt: payload.disbursedAt,
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">{t('REFUND_TITLE')}</h1>
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-mono text-text-secondary">
            {t('SCOPE_LABEL')} <span className="text-primary-text font-semibold">{timeRangeLabel}</span>
          </span>
        </div>
        <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">{t('REFUND_SUBTITLE')}</p>
      </div>

      <AdminFinanceRefundsTimeHorizonBar
        timeRange={timeRange}
        setTimeRange={setTimeRange}
        customStartDate={customStartDate}
        setCustomStartDate={setCustomStartDate}
        customEndDate={customEndDate}
        setCustomEndDate={setCustomEndDate}
        timeRangeLabel={timeRangeLabel}
        count={timeFilteredRefunds.length}
      />

      <AdminFinanceRefundsKpiGrid
        totalRefunded={totalRefunded}
        currencyCode={activeCurrencyCode}
        pendingCount={pendingCount}
        approvedCount={approvedCount}
        rejectedCount={rejectedCount}
        timeRangeLabel={timeRangeLabel}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-60 max-w-md">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input id="adm-finance-refunds-page-search" name="adm-finance-refunds-page-search"
            maxLength={100}
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('SEARCH_PLACEHOLDER')}
            aria-label={t('SEARCH_PLACEHOLDER')}
            className="min-h-11 w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-focus-ring"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="finance-refund-status">{t('FILTER_REFUND_STATUS')}</label>
          <select
            id="finance-refund-status"
            className="min-h-11 rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring w-40 cursor-pointer"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | AdminFinanceRefund['status'])}
          >
            <option value="all">{t('ALL_STATUS')}</option>
            <option value="pending">{t('PENDING')}</option>
            <option value="approved">{t('APPROVED')}</option>
            <option value="processed">{t('PROCESSED')}</option>
            <option value="rejected">{t('REJECTED')}</option>
          </select>
          {(search.trim() !== '' || statusFilter !== 'all' || timeRange !== 'all') && (
            <button
              type="button"
              onClick={() => { setSearch(''); setStatusFilter('all'); setTimeRange('all'); setCustomStartDate(''); setCustomEndDate(''); }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>{t('RESET')}</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 ps-2 border-s border-border">
            <AdminFinanceRefundCreateButton onSuccess={() => void refundsQuery.refetch()} />
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportAdminFinanceRefundsCsv(filtered, selectedBranch?.name)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors shadow-card cursor-pointer"
              title="Export refunds to CSV"
            >
              <Download size={14} className="text-success-text" aria-hidden="true" />
              <span>{t('EXPORT_CSV')}</span>
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportAdminFinanceRefundsExcel(filtered, selectedBranch?.name)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors shadow-card cursor-pointer"
              title="Export refunds to Excel (.xls) for CA/Accountant"
            >
              <FileSpreadsheet size={14} className="text-success-text" aria-hidden="true" />
              <span>{t('EXPORT_EXCEL')}</span>
            </button>
          </div>
        </div>
      </div>

      {loadError ? (
        <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card p-6 text-center" role="alert">
          <p className="text-base font-semibold text-text-primary">{t('REFUND_UNABLE')}</p>
          <p className="text-xs text-text-secondary">{loadError}</p>
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border px-3.5 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 bg-card text-text-primary hover:bg-surface-hover motion-safe:transition-colors mt-3"
            onClick={() => void refundsQuery.refetch()}
            disabled={refundsQuery.isFetching}
          >
            {t('RETRY')}
          </button>
        </div>
      ) : (
        <AdminFinanceRefundsTable
          refunds={filtered}
          isPending={isPending}
          selectedBranchName={selectedBranch?.name}
          onApprove={handleApproveRefund}
          onReject={handleRejectRefund}
          onViewDetail={(refund) => setDetailModalRefund(refund)}
          onDisburse={(refund) => setDisburseModalRefund(refund)}
        />
      )}

      <AdminFinanceRefundDetailModal
        refund={detailModalRefund}
        isOpen={Boolean(detailModalRefund)}
        onClose={() => setDetailModalRefund(null)}
        onApprove={handleApproveRefund}
        onReject={handleRejectRefund}
        onOpenDisburseModal={(refund) => setDisburseModalRefund(refund)}
        onMarkProcessed={(refund) => setDisburseModalRefund(refund)}
      />

      <AdminFinanceRefundDisburseModal
        refund={disburseModalRefund}
        isOpen={Boolean(disburseModalRefund)}
        onClose={() => setDisburseModalRefund(null)}
        onConfirmDisburse={handleConfirmDisburse}
      />
    </div>
  );
}

export default AdminFinanceRefundsPage;
