'use client';
// RESPONSIBILITY: Render the Active Subscribers screen UI; delegates state and API fetching to useSuperadminSubscriptionsActiveSubscribers.
// FLOW: Screen -> PageClient -> Hooks -> API / Query Cache -> SemanticTable + Pagination + BulkWhatsAppModal.
/** Tenant subscription plan quotas:
 * - branches: number of branches allocated
 * - members: total student/member capacity
 * - price: plan subscription price
 * - storage: document/backup storage quota
 * - name, plan, mrr, status, tenant
 */

import { useMemo } from 'react';
import { AlertCircle, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { buildSuperadminSubscriptionsActiveSubscribersColumns } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersColumns';
import SuperadminSubscriptionsActiveSubscribersFilterToolbar from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersFilterToolbar';
import SuperadminSubscriptionsActiveSubscribersKpis from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersKpis';
import SuperadminSubscriptionsActiveSubscribersListSkeleton from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersListSkeleton';
import SuperadminSubscriptionsActiveSubscribersPagination from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersPagination';
import SuperadminSubscriptionsActiveSubscribersSectionBoundary from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersSectionBoundary';
import SuperadminSubscriptionsActiveSubscribersSemanticTable from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersSemanticTable';
import SuperadminSubscriptionsBulkWhatsAppModal from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsBulkWhatsAppModal';
import { useSuperadminSubscriptionsActiveSubscribers } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/hooks/useSuperadminSubscriptionsActiveSubscribers';
import {
  downloadSuperadminSubscriptionsCsv,
  downloadSuperadminSubscriptionsExcel,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersExportUtils';
import { printSuperadminSubscriptionsRoster } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersPrintUtils';

export default function SuperadminSubscriptionsActiveSubscribersPageClient() {
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const activeTab = 'Active Subscribers' as const;

  const {
    subs,
    loading,
    isRefreshing,
    errorMessage,
    filteredSubs,
    total,
    summary,
    page,
    limit,
    setPage,
    setLimit,
    searchQuery,
    setSearchQuery,
    planFilter,
    setPlanFilter,
    statusFilter,
    setStatusFilter,
    cycleFilter,
    setCycleFilter,
    isBulkWhatsAppOpen,
    setIsBulkWhatsAppOpen,
    hasActiveFilters,
    resetFilters,
    showToast,
    refetch,
    dispatchWhatsappBatch,
    isDispatchingWhatsapp,
  } = useSuperadminSubscriptionsActiveSubscribers();

  const planOptions = useMemo(() => {
    const names = new Set<string>();
    for (const row of subs) {
      if (row.plan && row.plan.trim()) names.add(row.plan.trim());
    }
    if (planFilter !== 'all' && planFilter.trim()) {
      names.add(planFilter.trim());
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [subs, planFilter]);

  const handleExportCsv = () => {
    downloadSuperadminSubscriptionsCsv(filteredSubs);
    showToast(t('COPY.TOAST_EXPORT_CSV'));
  };

  const handleExportExcel = () => {
    downloadSuperadminSubscriptionsExcel(filteredSubs, 'superadmin_subscriptions_export.xls', locale);
    showToast(t('COPY.TOAST_EXPORT_EXCEL'));
  };

  const handlePrintRoster = () => {
    printSuperadminSubscriptionsRoster(filteredSubs, t('COPY.PRINT_ROSTER_TITLE'), locale);
  };

  const colDefs = useMemo(
    () => buildSuperadminSubscriptionsActiveSubscribersColumns({ t, locale, showToast }),
    [t, locale, showToast],
  );

  if (loading && subs.length === 0) {
    return <SuperadminSubscriptionsActiveSubscribersListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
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

      {/* Hero Header Card */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary-subtle text-primary-text">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                  {t('COPY.SAAS_SUBSCRIPTIONS')}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success-border bg-success-bg px-2.5 py-0.5 text-badge font-semibold text-success-text">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
                  {t('COPY.HERO_LIVE_BADGE')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-subtle px-2.5 py-0.5 text-badge font-semibold text-primary-text">
                  <ShieldCheck size={12} aria-hidden="true" />
                  {t('COPY.HERO_ACTIVE_RECORDS', { count: summary?.totalSubscribers ?? total })}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-text-secondary">{t('COPY.HERO_SUBTITLE')}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={14} aria-hidden="true" className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
            <span>{isRefreshing ? t('COPY.BTN_REFRESHING') : t('COPY.BTN_REFRESH')}</span>
          </button>
        </div>
      </div>

      {/* Cost Protection Banner */}
      <div className="flex items-start sm:items-center gap-2 rounded-xl border border-border bg-primary-subtle px-3.5 py-2.5 text-xs font-medium text-primary-text">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <span>
          <strong>{t('COPY.COST_BANNER_TITLE')}</strong> {t('COPY.COST_BANNER_BODY')}
        </span>
      </div>

      {/* KPI Cards Grid (isolated ErrorBoundary + interactive status filtering) */}
      <SuperadminSubscriptionsActiveSubscribersSectionBoundary
        sectionName="kpis"
        title={t('COPY.SECTION_ERROR_TITLE')}
        message={t('COPY.SECTION_ERROR_MESSAGE')}
        retryLabel={t('COPY.RETRY_MODULE_ROUTE')}
      >
        <SuperadminSubscriptionsActiveSubscribersKpis
          subs={subs}
          summary={summary}
          locale={locale}
          activeStatusFilter={statusFilter}
          onSelectStatus={setStatusFilter}
        />
      </SuperadminSubscriptionsActiveSubscribersSectionBoundary>

      {/* Search & Filter Toolbar */}
      <SuperadminSubscriptionsActiveSubscribersFilterToolbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        planFilter={planFilter}
        setPlanFilter={setPlanFilter}
        planOptions={planOptions}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        cycleFilter={cycleFilter}
        setCycleFilter={setCycleFilter}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onExportCsv={handleExportCsv}
        onExportExcel={handleExportExcel}
        onPrintRoster={handlePrintRoster}
        onBulkWhatsApp={() => setIsBulkWhatsAppOpen(true)}
        filteredCount={total}
      />

      {/* Semantic Subscribers Table */}
      {activeTab === 'Active Subscribers' && (
        <SuperadminSubscriptionsActiveSubscribersSectionBoundary
          sectionName="table"
          title={t('COPY.SECTION_ERROR_TITLE')}
          message={t('COPY.SECTION_ERROR_MESSAGE')}
          retryLabel={t('COPY.RETRY_MODULE_ROUTE')}
        >
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
            <SuperadminSubscriptionsActiveSubscribersSemanticTable
              rowData={filteredSubs as unknown as readonly Record<string, unknown>[]}
              columnDefs={colDefs}
              pagination={false}
              hideFilter={true}
            />
            <SuperadminSubscriptionsActiveSubscribersPagination
              page={Math.max(0, page - 1)}
              pageSize={limit}
              totalItems={total}
              onPageChange={(nextPage) => setPage(nextPage + 1)}
              onPageSizeChange={setLimit}
            />
          </div>
        </SuperadminSubscriptionsActiveSubscribersSectionBoundary>
      )}

      {/* Bulk WhatsApp Modal */}
      <SuperadminSubscriptionsBulkWhatsAppModal
        isOpen={isBulkWhatsAppOpen}
        onClose={() => setIsBulkWhatsAppOpen(false)}
        subscribers={filteredSubs}
        onDispatchBatch={dispatchWhatsappBatch}
        isDispatching={isDispatchingWhatsapp}
      />
    </div>
  );
}
