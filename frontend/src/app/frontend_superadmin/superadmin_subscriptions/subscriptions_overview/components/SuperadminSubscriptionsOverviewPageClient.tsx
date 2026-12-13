'use client';

import { useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import SuperadminSubscriptionsOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewListSkeleton';
import { ShieldCheck, Building2, Package, CheckCircle, Clock, AlertTriangle, History, Edit, MessageSquare, Mail, AlertCircle } from 'lucide-react';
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
    errorMessage,
    filteredSubscribers,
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
    showToast,
    handleOpenAction,
    handleOpenHistory,
    handleSaveAction,
    handleCreateSubscription,
  } = useSuperadminSubscriptionsOverview();

  const colDefs = useMemo<SemanticColumnDef[]>(() => [
    {
      headerName: t('COPY.TABLE_COLUMN_TENANT'),
      field: 'tenant',
      flex: 2,
      cellRenderer: (p: SemanticCellParams) => (
        <div className="flex items-center gap-2.5 py-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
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
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 w-fit">
            <Package size={11} className="text-indigo-600 dark:text-indigo-400" />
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
          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{formatSuperadminSubscriptionsMajorPreviewCurrency(Number(p.data?.mrr ?? 0), 'INR', locale)}</p>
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
                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                : isWarning
                ? 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300'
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
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-2 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/25 cursor-pointer"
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
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                title="Chat on WhatsApp"
              >
                <MessageSquare size={12} />
              </button>
            )}
            {sub.email && (
              <a
                href={`mailto:${sub.email}?subject=${encodeURIComponent(`Smart Library SaaS Subscription Notice - ${sub.tenant}`)}&body=${encodeURIComponent(`Hello ${sub.tenant},\n\nRegarding your ${sub.plan} subscription (${sub.status}).\n`)}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/15 text-blue-700 dark:text-blue-300 hover:bg-blue-500/25 cursor-pointer"
                title="Email Subscription Notice"
              >
                <Mail size={12} />
              </a>
            )}
            
            {/* Kept disabled test id hook for compatibility */}
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="hidden"
              data-testid={`superadmin-subscriptions-subscriptions-overview-unavailable-payment-status-${testIdSuffix}`}
            >
              {t('COPY.CHANGE_UNAVAILABLE')}
            </button>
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
        tenantsCount={subscribers.length}
        onNewSubscription={() => setIsNewModalOpen(true)}
      />

      <SuperadminSubscriptionsOverviewKpis subscribers={subscribers} locale={locale} />

      {/* Safety Policy Banner */}
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20 p-3.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-3">
        <ShieldCheck size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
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
        totalCount={subscribers.length}
      />

      {/* Semantic Table */}
      {loading && subscribers.length === 0 ? (
        <SuperadminSubscriptionsOverviewListSkeleton />
      ) : (
        <>
          {errorMessage && (
            <div
              className="flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger-bg p-4 text-sm text-danger-text"
              role="alert"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p className="min-w-0 flex-1 leading-relaxed">{errorMessage}</p>
            </div>
          )}
          <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
            <SuperadminSubscriptionsOverviewSemanticTable
              rowData={filteredSubscribers as unknown as readonly Record<string, unknown>[]}
              columnDefs={colDefs}
              pagination
              paginationPageSize={10}
              getRowId={({ data }) => String((data as Record<string, unknown>).id ?? (data as Record<string, unknown>).tenant)}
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
        isHistoryModalOpen={isHistoryModalOpen}
        onCloseHistoryModal={() => setIsHistoryModalOpen(false)}
      />
    </div>
  );
}
