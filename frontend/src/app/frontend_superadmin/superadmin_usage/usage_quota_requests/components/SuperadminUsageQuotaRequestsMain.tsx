// components/SuperadminUsageQuotaRequestsMain.tsx
// RESPONSIBILITY: Main orchestrator for Quota Upgrade Requests sub-module. Zero direct fetch calls.
'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SuperadminUsageQuotaRequestsKpiCards } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsKpiCards';
import { SuperadminUsageQuotaRequestsFilters } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsFilters';
import { SuperadminUsageQuotaRequestsTable } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsTable';
import { SuperadminUsageQuotaRequestsEmptyState } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsEmptyState';
import { SuperadminUsageQuotaRequestsApproveModal } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsApproveModal';
import { SuperadminUsageQuotaRequestsRejectModal } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsRejectModal';
import { useSuperadminUsageQuotaRequestsQueries } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/hooks/useSuperadminUsageQuotaRequestsQueries';
import { useSuperadminUsageQuotaRequestsStore } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/state/useSuperadminUsageQuotaRequestsStore';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/config/superadmin_usage_quota_requests.url_config';
import { SuperadminUsageQuotaRequestsSectionBoundary } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsSectionBoundary';

export function SuperadminUsageQuotaRequestsMain() {
  const t = useTranslations('SUPERADMIN_USAGE_QUOTA_REQUESTS');
  const { requests, total, kpis, isPending, isFetching, isError, refetch } = useSuperadminUsageQuotaRequestsQueries();
  const {
    page,
    pageSize,
    setPage,
    setPageSize,
    selectedRequest,
    isApproveModalOpen,
    isRejectModalOpen,
    openApproveModal,
    closeApproveModal,
    openRejectModal,
    closeRejectModal,
    resetFilters,
  } = useSuperadminUsageQuotaRequestsStore();

  return (
    <div className="space-y-6">
      {isError && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <span>{t('error_load')}</span>
          <button
            type="button"
            onClick={refetch}
            className="shrink-0 rounded-lg border border-danger-border bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            {t('retry')}
          </button>
        </div>
      )}

      {/* ── Sub-header Banner & Back Navigation ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-border bg-card shadow-card">
        <div className="flex items-center gap-3">
          <Link
            href={SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES.overview}
            className="p-2.5 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors shadow-xs motion-safe:active:scale-95"
            title={t('back_overview_title')}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2 flex-wrap">
              {t('title')}
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-warning-bg text-warning-text border border-warning-border">
                {t('badge_gate')}
              </span>
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {t('subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-success-text bg-success-bg border border-success-border px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xs">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> {t('badge_zero_billing')}
          </span>
        </div>
      </div>

      {/* ── KPI Summary Cards ── */}
      <SuperadminUsageQuotaRequestsSectionBoundary sectionName={t('boundary_kpis')}>
        <SuperadminUsageQuotaRequestsKpiCards kpis={kpis} />
      </SuperadminUsageQuotaRequestsSectionBoundary>

      {/* ── Filters Bar ── */}
      <div className="space-y-4">
        <SuperadminUsageQuotaRequestsFilters
          onRefresh={refetch}
          isRefreshing={isFetching && !isPending}
        />

        {/* ── Main Quota Requests Table or Empty State ── */}
        <SuperadminUsageQuotaRequestsSectionBoundary sectionName={t('boundary_table')}>
        {isPending ? (
          <div className="rounded-2xl border border-border bg-card p-12 text-center text-xs text-text-secondary">
            {t('loading')}
          </div>
        ) : requests.length === 0 ? (
          <SuperadminUsageQuotaRequestsEmptyState onReset={resetFilters} />
        ) : (
          <SuperadminUsageQuotaRequestsTable
            requests={requests}
            page={page}
            pageSize={pageSize}
            totalItems={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            onApprove={openApproveModal}
            onReject={openRejectModal}
          />
        )}
        </SuperadminUsageQuotaRequestsSectionBoundary>
      </div>

      {/* ── Approve Modal ── */}
      <SuperadminUsageQuotaRequestsApproveModal
        request={selectedRequest}
        isOpen={isApproveModalOpen}
        onClose={closeApproveModal}
      />

      {/* ── Reject Modal ── */}
      <SuperadminUsageQuotaRequestsRejectModal
        request={selectedRequest}
        isOpen={isRejectModalOpen}
        onClose={closeRejectModal}
      />
    </div>
  );
}