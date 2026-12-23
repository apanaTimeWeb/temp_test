// RESPONSIBILITY: Orchestrate layout, KPI filters, toolbar, semantic table, pagination, and modals for subscriptions_overview.
// DATA FLOW: Screen -> PageClient -> useSuperadminSubscriptionsOverview -> leaf child views.
'use client';

import { useEffect, useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import SuperadminSubscriptionsOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewListSkeleton';
import SuperadminSubscriptionsOverviewPagination from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewPagination';
import SuperadminSubscriptionsOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewSemanticTable';
import { buildSubscriptionsOverviewColumns } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewColumns';
import SuperadminSubscriptionsOverviewKpis from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewKpis';
import SuperadminSubscriptionsOverviewHeader from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewHeader';
import SuperadminSubscriptionsOverviewFilterBar from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewFilterBar';
import SuperadminSubscriptionsOverviewModals from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewModals';
import SuperadminSubscriptionsOverviewSectionBoundary from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewSectionBoundary';
import { useSuperadminSubscriptionsOverview } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverview';
import {
  downloadSuperadminSubscriptionsCsv,
  downloadSuperadminSubscriptionsExcel,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewExportUtils';
import { printSuperadminSubscriptionsRoster } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewPrintUtils';

export interface SuperadminSubscriptionsOverviewPageClientProps {
  initialSubscriptionId?: string;
  workflowView?: string;
}

export default function SuperadminSubscriptionsOverviewPageClient({
  initialSubscriptionId,
  workflowView,
}: SuperadminSubscriptionsOverviewPageClientProps) {
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const {
    subscribers,
    loading,
    isRefreshing,
    errorMessage,
    filteredSubscribers,
    total,
    summary,
    page,
    limit,
    setPage,
    setLimit,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    planFilter,
    setPlanFilter,
    cycleFilter,
    setCycleFilter,
    selectedSub,
    isActionModalOpen,
    setIsActionModalOpen,
    isNewModalOpen,
    setIsNewModalOpen,
    handleOpenNewModal,
    isHistoryModalOpen,
    setIsHistoryModalOpen,
    isBulkWhatsAppOpen,
    setIsBulkWhatsAppOpen,
    planCatalog,
    plansLoading,
    plansError,
    libraryCatalog,
    librariesLoading,
    librariesError,
    isCreating,
    isUpdating,
    isDispatchingWhatsapp,
    showToast,
    handleOpenAction,
    handleOpenHistory,
    handleSaveAction,
    handleCreateSubscription,
    handleDispatchWhatsappBatch,
    refetch,
  } = useSuperadminSubscriptionsOverview();

  const planOptions = useMemo(() => {
    const names = new Set<string>();
    for (const p of planCatalog) {
      if (p.name.trim()) names.add(p.name.trim());
    }
    for (const s of subscribers) {
      if (s.plan?.trim()) names.add(s.plan.trim());
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [planCatalog, subscribers]);

  // Effect contract: pre-select a subscription record when navigated via `?id=` deep link.
  useEffect(() => {
    if (!initialSubscriptionId || subscribers.length === 0) return;
    const match = subscribers.find((item) => item.id === initialSubscriptionId);
    if (match) handleOpenAction(match);
  }, [initialSubscriptionId, subscribers, handleOpenAction]);

  const colDefs = useMemo(
    () =>
      buildSubscriptionsOverviewColumns({
        locale,
        t: (key, values) => t(key as never, values as never),
        onOpenAction: handleOpenAction,
        onOpenHistory: handleOpenHistory,
        onShowToast: showToast,
      }),
    [locale, t, handleOpenAction, handleOpenHistory, showToast],
  );

  return (
    <div className="w-full max-w-full min-w-0 space-y-6" data-workflow-view={workflowView ?? 'overview'}>
      <SuperadminSubscriptionsOverviewHeader
        title={t('COPY.SAAS_SUBSCRIPTIONS')}
        tenantsCount={summary?.totalSubscriptions ?? total}
        onNewSubscription={handleOpenNewModal}
        onRefresh={() => void refetch()}
        isRefreshing={isRefreshing}
      />

      <SuperadminSubscriptionsOverviewSectionBoundary
        sectionName="kpis"
        title={t('COPY.MODULE_ROUTE_ERROR_TITLE')}
        message={t('COPY.MODULE_ROUTE_ERROR_MESSAGE')}
        retryLabel={t('COPY.RETRY_MODULE_ROUTE')}
      >
        <SuperadminSubscriptionsOverviewKpis
          subscribers={subscribers}
          summary={summary}
          locale={locale}
          activeStatusFilter={statusFilter}
          onSelectStatusFilter={setStatusFilter}
        />
      </SuperadminSubscriptionsOverviewSectionBoundary>

      <div className="rounded-xl border border-success-border bg-success-bg p-3.5 text-xs text-success-text flex items-start sm:items-center gap-3">
        <ShieldCheck size={18} className="text-success-text shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <div>
          <span className="font-bold text-text-primary">{t('COPY.SAFETY_POLICY_TITLE')} </span>
          {t('COPY.SAFETY_POLICY_BODY')}
        </div>
      </div>

      <SuperadminSubscriptionsOverviewFilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        planFilter={planFilter}
        setPlanFilter={setPlanFilter}
        cycleFilter={cycleFilter}
        setCycleFilter={setCycleFilter}
        planOptions={planOptions}
        onReset={() => {
          setSearchQuery('');
          setStatusFilter('all');
          setPlanFilter('all');
          setCycleFilter('all');
        }}
        onOpenBulkWhatsApp={() => setIsBulkWhatsAppOpen(true)}
        onExportCsv={() => {
          downloadSuperadminSubscriptionsCsv(filteredSubscribers);
          showToast(
            t('COPY.TOAST_EXPORT_CSV_COUNT', { count: filteredSubscribers.length, total }),
            'superadmin-subscriptions-export-csv',
          );
        }}
        onExportExcel={() => {
          downloadSuperadminSubscriptionsExcel(filteredSubscribers, 'superadmin_subscriptions_roster.xls', locale);
          showToast(
            t('COPY.TOAST_EXPORT_EXCEL_COUNT', { count: filteredSubscribers.length, total }),
            'superadmin-subscriptions-export-excel',
          );
        }}
        onPrint={() => printSuperadminSubscriptionsRoster(filteredSubscribers, undefined, locale)}
        filteredCount={filteredSubscribers.length}
        totalCount={total}
      />

      {loading && subscribers.length === 0 ? (
        <SuperadminSubscriptionsOverviewListSkeleton />
      ) : (
        <>
          {errorMessage && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-text"
              role="alert"
            >
              <div className="flex items-start gap-3 min-w-0">
                <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p className="min-w-0 flex-1 leading-relaxed">{errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => void refetch()}
                className="min-h-11 rounded-xl border border-danger-border bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {t('COPY.RETRY_MODULE_ROUTE')}
              </button>
            </div>
          )}
          <SuperadminSubscriptionsOverviewSectionBoundary
            sectionName="table"
            title={t('COPY.MODULE_ROUTE_ERROR_TITLE')}
            message={t('COPY.MODULE_ROUTE_ERROR_MESSAGE')}
            retryLabel={t('COPY.RETRY_MODULE_ROUTE')}
          >
            <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
              <SuperadminSubscriptionsOverviewSemanticTable
                rowData={filteredSubscribers as unknown as readonly Record<string, unknown>[]}
                columnDefs={colDefs}
                pagination={false}
                hideFilter={true}
                getRowId={({ data }) => String((data as Record<string, unknown>).id ?? (data as Record<string, unknown>).tenant)}
              />
              <SuperadminSubscriptionsOverviewPagination
                page={Math.max(0, page - 1)}
                pageSize={limit}
                totalItems={total}
                onPageChange={(nextPage) => setPage(nextPage + 1)}
                onPageSizeChange={setLimit}
              />
            </div>
          </SuperadminSubscriptionsOverviewSectionBoundary>
        </>
      )}

      <SuperadminSubscriptionsOverviewModals
        selectedSub={selectedSub}
        isActionModalOpen={isActionModalOpen}
        onCloseActionModal={() => setIsActionModalOpen(false)}
        onSaveAction={handleSaveAction}
        isUpdating={isUpdating}
        isNewModalOpen={isNewModalOpen}
        onCloseNewModal={() => setIsNewModalOpen(false)}
        onCreateSubscription={handleCreateSubscription}
        isCreating={isCreating}
        planCatalog={planCatalog}
        plansLoading={plansLoading}
        plansError={plansError}
        libraryCatalog={libraryCatalog}
        librariesLoading={librariesLoading}
        librariesError={librariesError}
        isHistoryModalOpen={isHistoryModalOpen}
        onCloseHistoryModal={() => setIsHistoryModalOpen(false)}
        isBulkWhatsAppOpen={isBulkWhatsAppOpen}
        onCloseBulkWhatsApp={() => setIsBulkWhatsAppOpen(false)}
        subscribers={filteredSubscribers}
        onDispatchWhatsappBatch={handleDispatchWhatsappBatch}
        isDispatchingWhatsapp={isDispatchingWhatsapp}
      />
    </div>
  );
}
