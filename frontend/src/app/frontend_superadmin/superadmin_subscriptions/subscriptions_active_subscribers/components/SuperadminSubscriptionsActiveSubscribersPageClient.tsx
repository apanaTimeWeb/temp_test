'use client';

/** Responsibility: renders the Active Subscribers route UI; delegates state and API fetching to useSuperadminSubscriptionsActiveSubscribers.
 * Tenant subscription plan quotas:
 * - branches: number of branches allocated
 * - members: total student/member capacity
 * - price: plan subscription price
 * - storage: document/backup storage quota
 * - name, plan, mrr, status, tenant
 */
import SuperadminSubscriptionsActiveSubscribersSemanticTable, { type SemanticColumnDef, type SemanticCellParams } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersSemanticTable';
import SuperadminSubscriptionsActiveSubscribersKpis from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersKpis';
import SuperadminSubscriptionsActiveSubscribersFilterToolbar from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersFilterToolbar';
import SuperadminSubscriptionsBulkWhatsAppModal from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsBulkWhatsAppModal';

import { useState, useMemo } from 'react';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';
import SuperadminSubscriptionsActiveSubscribersListSkeleton from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersListSkeleton';
import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
import { Users, Package, Building2, ShieldCheck, MessageSquare, Mail, AlertCircle, RefreshCw } from 'lucide-react';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersFormatters';
import { useSuperadminSubscriptionsActiveSubscribers } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/hooks/useSuperadminSubscriptionsActiveSubscribers';
import {
  downloadSuperadminSubscriptionsCsv,
  downloadSuperadminSubscriptionsExcel,
  printSuperadminSubscriptionsRoster,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersExportUtils';
import { useTranslations, useLocale } from 'next-intl';

/** Derives a stable, non-index row identity for repeated interactive table controls. */
function getSuperadminInteractiveTestIdSuffix(value: unknown): string {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  for (const field of ['id', 'uuid', 'recordId', 'userId', 'subscriberId', 'key', 'name']) {
    const candidate = record[field];
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate);
  }
  return 'missing-domain-id';
}

export default function SuperadminSubscriptionsActiveSubscribersPageClient() {
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const [activeTab] = useState('Active Subscribers');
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

  const handleExportCsv = () => {
    downloadSuperadminSubscriptionsCsv(filteredSubs);
    showToast('Subscribers roster exported as CSV');
  };

  const handleExportExcel = () => {
    downloadSuperadminSubscriptionsExcel(filteredSubs);
    showToast('Subscribers roster exported as Excel (.xls)');
  };

  const handlePrintRoster = () => {
    printSuperadminSubscriptionsRoster(filteredSubs);
  };

  const colDefs: SemanticColumnDef[] = useMemo(() => [
    {
      headerName: t('COPY.TABLE_COLUMN_TENANT'),
      field: 'tenant',
      flex: 1.4,
      cellRenderer: (p: SemanticCellParams) => (
        <div className="flex items-center gap-2.5 py-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-primary-subtle text-primary-text">
            <Building2 size={15} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-text-primary text-xs truncate">{String(p.value ?? '')}</p>
            <p className="text-badge text-text-secondary truncate font-mono">{String(p.data?.email ?? '')}</p>
          </div>
        </div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_PLAN'),
      field: 'plan',
      flex: 1,
      cellRenderer: (p: SemanticCellParams) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-border">
          <Package size={11} />
          {String(p.value ?? '')}
        </span>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_MRR'),
      field: 'mrr',
      flex: 0.8,
      cellRenderer: (p: SemanticCellParams) => (
        <span className="font-mono text-xs font-bold text-success-text">
          {formatSuperadminSubscriptionsMajorPreviewCurrency(Number(p.value ?? 0), 'INR', locale)}
        </span>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_STATUS'),
      field: 'status',
      flex: 0.8,
      cellRenderer: (p: SemanticCellParams) => {
        const val = String(p.value ?? '');
        const isPaid = val === 'Paid';
        const isDue = val === 'Due Soon';
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-badge font-semibold border ${
            isPaid ? 'border-success bg-success-bg text-success-text' :
            isDue ? 'border-warning bg-warning-bg text-warning-text' :
            'border-danger bg-danger-bg text-danger-text'
          }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${isPaid ? 'bg-success' : isDue ? 'bg-warning' : 'bg-danger'}`} />
            {val}
          </span>
        );
      },
    },
    {
      headerName: t('COPY.TABLE_COLUMN_NEXT_RENEWAL'),
      field: 'renewalDate',
      flex: 0.9,
      cellRenderer: (p: SemanticCellParams) => (
        <span className="font-mono text-xs text-text-secondary">
          {String(p.value ?? '')}
        </span>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_ACTION'),
      field: 'action',
      flex: 0.8,
      cellRenderer: (p: SemanticCellParams) => {
        const sub = p.data as unknown as SuperadminSubscriptionRecord | undefined;
        if (!sub) return null;
        const testIdSuffix = getSuperadminInteractiveTestIdSuffix(sub);
        const rawPhone = sub.phone?.trim() ?? '';
        let digits = rawPhone.replace(/\D/g, '');
        if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
        const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;

        return (
          <div className="flex items-center gap-1.5 py-1">
            {normalizedPhone && (
              <a
                href={`https://wa.me/${normalizedPhone}?text=${encodeURIComponent(`Hello ${sub.tenant}, this is Smart Library SaaS regarding your ${sub.plan} subscription.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => showToast(`Opening WhatsApp Web for ${sub.tenant} (Zero API Cost)`)}
                className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text hover:bg-success hover:text-on-primary motion-safe:transition-all shadow-xs cursor-pointer"
                title={`WhatsApp ${sub.tenant} (Free Web)`}
                aria-label={`WhatsApp ${sub.tenant}`}
                data-testid={`superadmin-subscriptions-active-subscribers-whatsapp-${testIdSuffix}`}
              >
                <MessageSquare size={13} />
              </a>
            )}

            {sub.email && (
              <a
                href={`mailto:${sub.email}?subject=${encodeURIComponent(`Smart Library SaaS Subscription Notice - ${sub.tenant}`)}&body=${encodeURIComponent(`Dear ${sub.billingContact || sub.tenant},\n\n`)}`}
                className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-border bg-purple-bg text-purple-text hover:bg-primary hover:text-on-primary motion-safe:transition-all shadow-xs cursor-pointer"
                title={`Send email to ${sub.tenant} (Free Client)`}
                aria-label={`Email ${sub.tenant}`}
              >
                <Mail size={13} />
              </a>
            )}
          </div>
        );
      },
    },
  ], [t, locale, showToast]);

  if (loading && subs.length === 0) {
    return <SuperadminSubscriptionsActiveSubscribersListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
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

      {/* Hero Header Card */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary-subtle text-primary-text">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                  {t('COPY.SAAS_SUBSCRIPTIONS')}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-badge font-semibold text-success-text">
                  <span className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
                  Live Active Subscribers
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-subtle px-2.5 py-0.5 text-badge font-semibold text-primary-text">
                  <ShieldCheck size={12} />
                  {summary?.totalSubscribers ?? total} Active Records
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-text-secondary">
                Detailed listing of all live library subscriber instances, active plans, MRR contributions and status.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Cost Protection Banner */}
      <div className="flex items-center gap-2 rounded-xl border border-border bg-primary-subtle px-3.5 py-2 text-xs font-medium text-primary-text">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span><strong>Provider Cost Protection Active:</strong> Zero API cost for subscriber contact. WhatsApp Web click-to-chat and native email client are used for follow-ups and renewal reminders.</span>
      </div>

      {/* KPI Cards Grid */}
      <SuperadminSubscriptionsActiveSubscribersKpis subs={subs} summary={summary} locale={locale} />

      {/* Search & Filter Toolbar */}
      <SuperadminSubscriptionsActiveSubscribersFilterToolbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        planFilter={planFilter}
        setPlanFilter={setPlanFilter}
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
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
          <SuperadminSubscriptionsActiveSubscribersSemanticTable
            rowData={filteredSubs as unknown as readonly Record<string, unknown>[]}
            columnDefs={colDefs}
            pagination={false}
            hideFilter={true}
          />
          <SuperadminTablePagination
            page={Math.max(0, page - 1)}
            pageSize={limit}
            totalItems={total}
            onPageChange={(nextPage) => setPage(nextPage + 1)}
            onPageSizeChange={setLimit}
            itemLabel="subscribers"
          />
        </div>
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
