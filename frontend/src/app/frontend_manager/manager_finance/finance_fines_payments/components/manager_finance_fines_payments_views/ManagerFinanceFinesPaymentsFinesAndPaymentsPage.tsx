'use client';

import { ManagerFinanceFinesPaymentsLoadingState } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/ManagerFinanceFinesPaymentsLoadingState';
import { ManagerFinanceFinesPaymentsActionModal, type FineActionTarget } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsActionModal';
import { ManagerFinanceFinesPaymentsIssueModal } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsIssueModal';
import ManagerFinanceFinesPaymentsDashboardTab from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsDashboardTab';
import ManagerFinanceFinesPaymentsHeaderBanner from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsHeaderBanner';
import ManagerFinanceFinesPaymentsReceiptModal from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsReceiptModal';
import { buildHistoryCols, buildPendingCols, buildReceiptsCols } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTableColumns';
import ManagerFinanceFinesPaymentsTablesSection from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTablesSection';
import ManagerFinanceFinesPaymentsTabsBar from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTabsBar';
import ManagerFinanceFinesPaymentsTimeHorizonBar, { type ManagerFinanceTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTimeHorizonBar';
import { setManagerFineRenewalFlag } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import { MANAGER_FINANCE_FINES_PAYMENTS_ROUTES } from '@/app/frontend_manager/manager_finance/finance_fines_payments/config/manager_finance_fines_payments.url_config';
import { createIdempotencyKey } from '@/lib/api';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useManagerFinesPaymentsFormatting } from '@/app/frontend_manager/manager_finance/finance_fines_payments/hooks/ManagerFinanceFinesPaymentsFormattingHook';
import { useManagerFinanceFinesPaymentsPageData } from '@/app/frontend_manager/manager_finance/finance_fines_payments/hooks/useManagerFinanceFinesPaymentsPageData';
import type { ManagerFinanceFinesPaymentsRouteQueryProps } from '@/app/frontend_manager/manager_finance/finance_fines_payments/types/ManagerFinanceFinesPaymentsComponentTypes';
import { AlertCircle, CheckCircle, DollarSign, Receipt, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export type { ManagerFinanceTimeHorizon };

export interface ManagerReceiptRecord {
  id: string;
  receiptNumber: string;
  txnId: string;
  member: string;
  plan: string;
  lateFee: number;
  amount: number;
  mode: string;
  date: string;
  status: string;
  phone: string;
  email: string;
  collectedBy: string;
}

const TABS = [
  { id: 'dashboard', labelKey: 'fines_dashboard_tab', icon: DollarSign },
  { id: 'pending', labelKey: 'pending_fines_tab', icon: AlertCircle },
  { id: 'paid', labelKey: 'paid_fines_tab', icon: CheckCircle },
  { id: 'partiallyPaid', labelKey: 'partially_paid_tab', icon: RotateCcw },
  { id: 'receipts', labelKey: 'receipts_tab', icon: Receipt },
] as const;

export default function ManagerFinanceFinesPaymentsFinesAndPaymentsPage(_routeQuery: ManagerFinanceFinesPaymentsRouteQueryProps) {
  const router = useRouter();
  const tManagerUi = useTranslations('manager.manager_fines_payments.ui');
  const tErrors = useTranslations('manager.manager_fines_payments.errors');
  const { formatCurrency } = useManagerFinesPaymentsFormatting();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedReceipt, setSelectedReceipt] = useState<ManagerReceiptRecord | null>(null);
  const [tableSearchQuery, setTableSearchQuery] = useState('');
  const [receiptModeFilter, setReceiptModeFilter] = useState('all');
  const [fineTypeFilter, setFineTypeFilter] = useState('all');
  const [historyModeFilter, setHistoryModeFilter] = useState('all');
  const [localRenewalAdded, setLocalRenewalAdded] = useState<Set<string>>(new Set());
  const [actionTarget, setActionTarget] = useState<FineActionTarget | null>(null);
  const [isIssueOpen, setIsIssueOpen] = useState(false);

  const {
    timeHorizon, setTimeHorizon, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate,
    page, setPage, pageSize, setPageSize, finesTotal, ledgerTotal, kpisCounts, paymentModeTotals,
    timeHorizonLabel, livePendingFines, liveHistoryRows, receiptRows, horizonPending, horizonHistory, horizonReceipts, filteredPendingFines, filteredHistoryRows, filteredReceiptRows,
    dashboardKpis, isLoading, isFetching, error, refetch, waiveFine, collectFine, isWaiving, isCollecting,
    handleExportReceiptsCsv, handleExportPendingFinesCsv, handleExportHistoryCsv,
    handleShareWhatsApp, handleShareEmail, handleShareSms, translateFineType, translatePaymentMode,
  } = useManagerFinanceFinesPaymentsPageData({
    formatCurrency, activeTab, tableSearchQuery, fineTypeFilter, historyModeFilter, receiptModeFilter, tManagerUi,
  });

  const handleSyncLedger = useCallback(async () => {
    const res = await refetch();
    if (!res.error) {
      toast.success(tManagerUi('toast_ledger_synced'), { id: 'fines-sync-ledger-success' });
    }
  }, [refetch, tManagerUi]);

  const renewalAddedFines = useMemo(() => {
    const next = new Set(localRenewalAdded);
    for (const f of livePendingFines) if (f.addToRenewal) next.add(f.id);
    return next;
  }, [livePendingFines, localRenewalAdded]);
  const handleAddToRenewal = useCallback(async (fine: { id: string; member: string; amount: number }) => {
    setLocalRenewalAdded((prev) => new Set(prev).add(fine.id));
    try {
      const res = await setManagerFineRenewalFlag(fine.id, true, createIdempotencyKey());
      if (!res.success) {
        setLocalRenewalAdded((prev) => { const next = new Set(prev); next.delete(fine.id); return next; });
        toast.error(resolveSafeApiErrorMessage(res.message, res.statusCode, tErrors('GENERIC_BODY')), { id: 'fines-renewal-flag-error' });
        return;
      }
      const qs = new URLSearchParams({ fineId: fine.id });
      toast.info(tManagerUi('toast_opening_renewals', { id: fine.id, amount: formatCurrency(fine.amount) }), { id: 'fines-add-renewal-nav' });
      router.push(`${MANAGER_FINANCE_FINES_PAYMENTS_ROUTES.RENEWALS}?${qs.toString()}`);
    } catch {
      setLocalRenewalAdded((prev) => { const next = new Set(prev); next.delete(fine.id); return next; });
      toast.error(tErrors('GENERIC_BODY'), { id: 'fines-renewal-flag-error' });
    }
  }, [formatCurrency, router, tErrors, tManagerUi]);

  const handleCollectFine = useCallback((fine: { id: string; member: string; amount: number }) => setActionTarget({ kind: 'collect', fine }), []);
  const handleWaiveFine = useCallback((fine: { id: string; member: string; amount: number }) => setActionTarget({ kind: 'waive', fine }), []);

  const handleSubmitCollect = useCallback(async (payload: { id: string; member: string; amountPaidMinor: number; paymentMode: 'CASH' | 'UPI' | 'CARD' | 'BANK'; referenceId?: string }) => {
    try {
      await collectFine({ id: payload.id, amountPaidMinor: payload.amountPaidMinor, paymentMode: payload.paymentMode, referenceId: payload.referenceId });
      toast.success(tManagerUi('toast_fine_collected', { amount: formatCurrency(payload.amountPaidMinor), member: payload.member }), { id: 'fines-collect-success' });
      setActionTarget(null);
    } catch {
      // Handled by hook onError toast
    }
  }, [collectFine, formatCurrency, tManagerUi]);

  const handleSubmitWaive = useCallback(async (payload: { id: string; member: string; waiveAmountMinor: number; reason: string }) => {
    try {
      await waiveFine({ id: payload.id, waiveAmountMinor: payload.waiveAmountMinor, reason: payload.reason });
      toast.success(tManagerUi('toast_fine_waived', { member: payload.member }), { id: 'fines-waive-success' });
      setActionTarget(null);
    } catch {
      // Handled by hook onError toast
    }
  }, [waiveFine, tManagerUi]);

  const pendingCols = useMemo(
    () =>
      buildPendingCols(
        formatCurrency,
        translateFineType,
        tManagerUi,
        handleAddToRenewal,
        renewalAddedFines,
        handleCollectFine,
        handleWaiveFine,
        isWaiving || isCollecting,
      ),
    [formatCurrency, translateFineType, tManagerUi, handleAddToRenewal, renewalAddedFines, handleCollectFine, handleWaiveFine, isWaiving, isCollecting]
  );
  const historyCols = useMemo(
    () => buildHistoryCols(formatCurrency, translateFineType, translatePaymentMode, tManagerUi),
    [formatCurrency, translateFineType, translatePaymentMode, tManagerUi]
  );
  const receiptsCols = useMemo(
    () =>
      buildReceiptsCols({
        formatCurrency,
        translatePaymentMode,
        tManagerUi,
        onSelectReceipt: setSelectedReceipt,
        onPrintReceipt: () => window.print(),
        onShareWhatsApp: handleShareWhatsApp,
        onShareEmail: handleShareEmail,
        onShareSms: handleShareSms,
      }),
    [formatCurrency, translatePaymentMode, tManagerUi, handleShareWhatsApp, handleShareEmail, handleShareSms]
  );

  const handleResetFilters = () => {
    setTableSearchQuery('');
    setFineTypeFilter('all');
    setHistoryModeFilter('all');
    setReceiptModeFilter('all');
    setTimeHorizon('all');
    setCustomStartDate('');
    setCustomEndDate('');
    setPage(1);
  };

  const tabsWithCounts = useMemo(
    () =>
      TABS.map((tab) => ({
        ...tab,
        count:
          tab.id === 'pending'
            ? (kpisCounts ? kpisCounts.pending : horizonPending.filter((f) => f.status === 'Pending').length)
            : tab.id === 'partiallyPaid'
              ? (kpisCounts ? kpisCounts.partiallyPaid : horizonPending.filter((f) => f.status === 'Partially Paid').length)
              : tab.id === 'paid'
                ? (kpisCounts ? kpisCounts.paid : horizonHistory.length)
                : tab.id === 'receipts'
                  ? (kpisCounts ? kpisCounts.receipts : horizonReceipts.length)
                  : null,
      })),
    [kpisCounts, horizonPending, horizonHistory.length, horizonReceipts.length]
  );

  const headerExportCsv =
    activeTab === 'pending' || activeTab === 'partiallyPaid'
      ? handleExportPendingFinesCsv
      : activeTab === 'paid'
        ? handleExportHistoryCsv
        : handleExportReceiptsCsv;
  const headerExportTitle =
    activeTab === 'pending'
      ? 'Export Pending Fines CSV'
      : activeTab === 'partiallyPaid'
        ? 'Export Partially Paid Fines CSV'
        : activeTab === 'paid'
          ? 'Export Paid Fines CSV'
          : 'Export Receipts CSV';

  if (isLoading && livePendingFines.length === 0 && liveHistoryRows.length === 0 && receiptRows.length === 0) {
    return <ManagerFinanceFinesPaymentsLoadingState />;
  }

  return (
    <div
      className="fin-fines-theme mgr-page-animate relative pb-12 space-y-6"
      data-testid="manager-finance-fines-and-payments-page"
      data-route-view={_routeQuery.view}
      data-route-id={_routeQuery.id}
    >
      <ManagerFinanceFinesPaymentsHeaderBanner
        receiptsCount={filteredReceiptRows.length} timeHorizonLabel={timeHorizonLabel} isSyncing={isFetching}
        onSyncLedger={() => void handleSyncLedger()} onViewReceipts={() => setActiveTab('receipts')} onIssueFine={() => setIsIssueOpen(true)}
        financeLabel={tManagerUi('finance')} finesPaymentsTitle={tManagerUi('fines_payments')}
        scopeDescription={tManagerUi('manage_fine_collections_view_pending_dues_and_request_re_7b6cc6')}
        warningNotice={tManagerUi('this_page_displays_sample_financial_records_for_layout_r_04f8ef')}
        onExportCsv={headerExportCsv} exportCsvTitle={headerExportTitle} onPrint={() => window.print()}
      />

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => void refetch()} className="min-h-11 px-4 py-1.5 rounded-lg border border-danger bg-card text-danger-text font-semibold text-xs hover:bg-danger hover:text-on-danger cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{tManagerUi('retry')}</button>
        </div>
      )}

      <ManagerFinanceFinesPaymentsTimeHorizonBar
        timeHorizon={timeHorizon} onChangeTimeHorizon={setTimeHorizon} customStartDate={customStartDate}
        onCustomStartDateChange={setCustomStartDate} customEndDate={customEndDate} onCustomEndDateChange={setCustomEndDate}
      />

      <ManagerFinanceFinesPaymentsTabsBar
        tabs={tabsWithCounts} activeTab={activeTab} getTabLabel={(k) => tManagerUi(k)}
        onSelectTab={(tabId) => { setActiveTab(tabId); handleResetFilters(); }}
      />

      <div className="mgr-card p-6 min-h-96 w-full shadow-card border border-border rounded-2xl bg-card">
        {activeTab === 'dashboard' && (
          <ManagerFinanceFinesPaymentsDashboardTab
            overviewTitle={tManagerUi('fine_collection_overview')}
            timeHorizonSubtitle={tManagerUi('synchronized_with_horizon', { horizon: timeHorizonLabel })}
            timeHorizonLabel={timeHorizonLabel}
            kpis={dashboardKpis}
            getKpiLabel={(k) => tManagerUi(k)}
            receipts={horizonReceipts}
            paymentModeTotals={paymentModeTotals}
            onSelectKpi={(targetTab, filterType) => {
              setActiveTab(targetTab);
              setFineTypeFilter(filterType);
              setPage(1);
            }}
          />
        )}

        {activeTab !== 'dashboard' && (
          <ManagerFinanceFinesPaymentsTablesSection
            activeTab={activeTab}
            tableSearchQuery={tableSearchQuery}
            onTableSearchQueryChange={setTableSearchQuery}
            fineTypeFilter={fineTypeFilter}
            onFineTypeFilterChange={setFineTypeFilter}
            historyModeFilter={historyModeFilter}
            onHistoryModeFilterChange={setHistoryModeFilter}
            receiptModeFilter={receiptModeFilter}
            onReceiptModeFilterChange={setReceiptModeFilter}
            onResetFilters={handleResetFilters}
            timeHorizon={timeHorizon}
            timeHorizonLabel={timeHorizonLabel}
            filteredPendingFines={filteredPendingFines}
            filteredHistoryRows={filteredHistoryRows}
            filteredReceiptRows={filteredReceiptRows}
            totalReceiptsCount={ledgerTotal}
            pendingCols={pendingCols}
            historyCols={historyCols}
            receiptsCols={receiptsCols}
            onExportPendingFinesCsv={handleExportPendingFinesCsv}
            onExportHistoryCsv={handleExportHistoryCsv}
            onExportReceiptsCsv={handleExportReceiptsCsv}
            tabLabel={tManagerUi(TABS.find((tab) => tab.id === activeTab)?.labelKey ?? 'fines_dashboard_tab')}
            emptySearchMessage={tManagerUi('no_receipts_found')}
            prevPageLabel={tManagerUi('previous_page')}
            nextPageLabel={tManagerUi('next_page')}
            serverPage={page}
            serverPageSize={pageSize}
            serverTotal={activeTab === 'receipts' ? ledgerTotal : finesTotal}
            onServerPageChange={setPage}
            onServerPageSizeChange={setPageSize}
          />
        )}
      </div>

      <ManagerFinanceFinesPaymentsActionModal
        target={actionTarget}
        isSubmitting={isWaiving || isCollecting}
        formatCurrency={formatCurrency}
        onClose={() => setActionTarget(null)}
        onSubmitCollect={handleSubmitCollect}
        onSubmitWaive={handleSubmitWaive}
      />
      <ManagerFinanceFinesPaymentsIssueModal isOpen={isIssueOpen} onClose={() => setIsIssueOpen(false)} onCreated={async () => { await refetch(); }} />

      <ManagerFinanceFinesPaymentsReceiptModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        formatCurrency={formatCurrency}
        onPrint={() => window.print()}
        onShareWhatsApp={handleShareWhatsApp}
        onShareEmail={handleShareEmail}
        onShareSms={handleShareSms}
      />
    </div>
  );
}
