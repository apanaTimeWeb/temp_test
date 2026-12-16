'use client';

import { useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import SuperadminSubscriptionsOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewListSkeleton';
import { ShieldCheck, Building2, Package, CheckCircle, Clock, AlertTriangle, History, Edit, MessageSquare, Mail, AlertCircle } from 'lucide-react';
import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
import SuperadminSubscriptionsOverviewSemanticTable, {
  type SemanticColumnDef,
  type SemanticCellParams,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewSemanticTable';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';
import type { SuperadminSubscriptionRecord, SuperadminSubscriptionPaymentStatus } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import SuperadminSubscriptionsOverviewKpis from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewKpis';
import SuperadminSubscriptionsOverviewHeader from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewHeader';
import SuperadminSubscriptionsOverviewFilterBar from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewFilterBar';
import SuperadminSubscriptionsOverviewModals from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewModals';
import { useSuperadminSubscriptionsOverview } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverview';
import {
  downloadSuperadminSubscriptionsCsv,
  downloadSuperadminSubscriptionsExcel,
  printSuperadminSubscriptionsRoster,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewExportUtils';

function getSuperadminInteractiveTestIdSuffix(value: unknown): string {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  for (const field of ['id', 'uuid', 'recordId', 'tenant', 'name']) {
    const candidate = record[field];
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate);
  }
  return 'missing-domain-id';
}

export default function SuperadminSubscriptionsOverviewPageClient() {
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
    selectedSub,
    isActionModalOpen,
    setIsActionModalOpen,
    isNewModalOpen,
    setIsNewModalOpen,
    isHistoryModalOpen,
    setIsHistoryModalOpen,
    planCatalog,
    plansLoading,
    showToast,
    handleOpenAction,
    handleOpenHistory,
    handleSaveAction,
    handleCreateSubscription,
    refetch,
  } = useSuperadminSubscriptionsOverview();

  const colDefs = useMemo<SemanticColumnDef[]>(() => [
    {
      headerName: t('COPY.TABLE_COLUMN_TENANT'),
      field: 'tenant',
      flex: 2,
      cellRenderer: (p: SemanticCellParams) => (
        <div className="flex items-center gap-2.5 py-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-primary-subtle text-primary-text">
            <Building2 size={15} />
          </div>
          <div>
            <span className="font-semibold text-text-primary">{String(p.value ?? '')}</span>
            <div className="text-xs text-text-secondary">{String(p.data?.email || p.data?.phone || 'Central Library Account')}</div>
          </div>
        </div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_PLAN'),
      field: 'plan',
      flex: 1.3,
      cellRenderer: (p: SemanticCellParams) => (
        <div className="flex flex-col gap-0.5">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-primary-subtle px-2 py-0.5 text-xs font-semibold text-primary-text w-fit">
            <Package size={11} className="text-primary-text" />
            {String(p.value ?? '')}
          </span>
          <span className="text-xs text-text-secondary">{String(p.data?.branchesCount ?? 1)} Branches Allowed</span>
        </div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_CYCLE_MRR'),
      field: 'mrr',
      flex: 1.2,
      cellRenderer: (p: SemanticCellParams) => (
        <div>
          <p className="text-sm font-bold text-success-text">{formatSuperadminSubscriptionsMajorPreviewCurrency(Number(p.data?.mrr ?? 0), 'INR', locale)}</p>
          <span className="inline-flex rounded bg-surface px-1.5 py-0.5 text-xs font-semibold text-text-secondary">
            {String(p.data?.cycle || 'Monthly')}
          </span>
        </div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_STATUS'),
      field: 'status',
      flex: 1.2,
      cellRenderer: (p: SemanticCellParams) => {
        const val = String(p.value ?? '');
        const isGood = val === 'Active' || val === 'Paid';
        const isWarning = val === 'Due Soon' || val === 'Trial' || val === 'Grace Period' || val === 'Past Due';
        return (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
              isGood
                ? 'border-success bg-success-bg text-success-text'
                : isWarning
                ? 'border-warning bg-warning-bg text-warning-text'
                : 'border-danger bg-danger-bg text-danger-text'
            }`}
          >
            {isGood ? <CheckCircle size={10} /> : isWarning ? <Clock size={10} /> : <AlertTriangle size={10} />}
            {val}
          </span>
        );
      },
    },
    {
      headerName: t('COPY.TABLE_COLUMN_ACTIONS'),
      flex: 2.2,
      minWidth: 200,
      cellRenderer: (p: SemanticCellParams) => {
        if (!p.data) return null;
        const sub = p.data as unknown as SuperadminSubscriptionRecord;
        const testIdSuffix = getSuperadminInteractiveTestIdSuffix(p.data);
        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => handleOpenAction(sub)}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-primary-subtle px-2 py-1 text-xs font-semibold text-primary-text hover:bg-surface-hover cursor-pointer"
              title="Manage Plan & Status"
            >
              <Edit size={12} />
              <span>Manage</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenHistory(sub)}
              className="inline-flex items-center gap-1 rounded-lg border border-border/60 bg-surface px-2 py-1 text-xs font-medium text-text-primary hover:bg-surface-hover cursor-pointer"
              title="View History & Audit Trail"
            >
              <History size={12} />
              <span>Audit</span>
            </button>
            {sub.phone && (
              <button
                type="button"
                onClick={() => {
                  const raw = sub.phone ?? '';
                  let digits = raw.replace(/\D/g, '');
                  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
                  const phone = digits.length === 10 ? `91${digits}` : digits;
                  if (!phone) return;
                  const msg = `Hello ${sub.tenant}, greetings from SaaS SuperAdmin regarding your ${sub.plan} subscription (${sub.status}).`;
                  const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                  if (popup) popup.opener = null;
                  showToast(`Opened WhatsApp chat for ${sub.tenant}`);
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text hover:bg-surface-hover cursor-pointer"
                title="Chat on WhatsApp"
              >
                <MessageSquare size={12} />
              </button>
            )}
            {sub.email && (
              <a
                href={`mailto:${sub.email}?subject=${encodeURIComponent(`Smart Library SaaS Subscription Notice - ${sub.tenant}`)}&body=${encodeURIComponent(`Hello ${sub.tenant},\n\nRegarding your ${sub.plan} subscription (${sub.status}).\n`)}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-info bg-info-bg text-info-text hover:bg-surface-hover cursor-pointer"
                title="Email Subscription Notice"
                data-testid={`superadmin-subscriptions-overview-mail-${testIdSuffix}`}
              >
                <Mail size={12} />
              </a>
            )}
          </div>
        );
      },
    },
  ], [locale, t, handleOpenAction, handleOpenHistory]);

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      {/* Hero Header Card */}
      <SuperadminSubscriptionsOverviewHeader
        title={t('COPY.SAAS_SUBSCRIPTIONS')}
        tenantsCount={summary?.totalSubscriptions ?? total}
        onNewSubscription={() => setIsNewModalOpen(true)}
        onRefresh={() => void refetch()}
        isRefreshing={isRefreshing}
      />

      <SuperadminSubscriptionsOverviewKpis subscribers={subscribers} summary={summary} locale={locale} />

      {/* Safety Policy Banner */}
      <div className="rounded-xl border border-success bg-success-bg p-3.5 text-xs text-success-text flex items-center gap-3">
        <ShieldCheck size={18} className="text-success-text shrink-0" />
        <div>
          <span className="font-bold text-text-primary">Zero Data Deletion Guarantee: </span>
          Overdue renewals enter an automatic 7-day Grace Period. If expired, access transitions to Restricted Read-Only mode. Database records and data export rights are never deleted.
        </div>
      </div>

      {/* Filter, Search & Export Toolbar */}
      <SuperadminSubscriptionsOverviewFilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        onReset={() => {
          setSearchQuery('');
          setStatusFilter('all');
        }}
        onExportCsv={() => {
          downloadSuperadminSubscriptionsCsv(filteredSubscribers);
          showToast('Subscriptions roster exported as CSV');
        }}
        onExportExcel={() => {
          downloadSuperadminSubscriptionsExcel(filteredSubscribers);
          showToast('Subscriptions roster exported as Excel (.xls)');
        }}
        onPrint={() => printSuperadminSubscriptionsRoster(filteredSubscribers)}
        filteredCount={filteredSubscribers.length}
        totalCount={total}
      />

      {/* Semantic Table */}
      {loading && subscribers.length === 0 ? (
        <SuperadminSubscriptionsOverviewListSkeleton />
      ) : (
        <>
          {errorMessage && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg p-4 text-sm text-danger-text"
              role="alert"
            >
              <div className="flex items-start gap-3 min-w-0">
                <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p className="min-w-0 flex-1 leading-relaxed">{errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => void refetch()}
                className="rounded-xl border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
          <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
            <SuperadminSubscriptionsOverviewSemanticTable
              rowData={filteredSubscribers as unknown as readonly Record<string, unknown>[]}
              columnDefs={colDefs}
              pagination={false}
              hideFilter={true}
              getRowId={({ data }) => String((data as Record<string, unknown>).id ?? (data as Record<string, unknown>).tenant)}
            />
            <SuperadminTablePagination
              page={Math.max(0, page - 1)}
              pageSize={limit}
              totalItems={total}
              onPageChange={(nextPage) => setPage(nextPage + 1)}
              onPageSizeChange={setLimit}
              itemLabel="subscriptions"
            />
          </div>
        </>
      )}

      {/* Action Modals */}
      <SuperadminSubscriptionsOverviewModals
        selectedSub={selectedSub}
        isActionModalOpen={isActionModalOpen}
        onCloseActionModal={() => setIsActionModalOpen(false)}
        onSaveAction={handleSaveAction}
        isNewModalOpen={isNewModalOpen}
        onCloseNewModal={() => setIsNewModalOpen(false)}
        onCreateSubscription={handleCreateSubscription}
        planCatalog={planCatalog}
        plansLoading={plansLoading}
        isHistoryModalOpen={isHistoryModalOpen}
        onCloseHistoryModal={() => setIsHistoryModalOpen(false)}
      />
    </div>
  );
}
