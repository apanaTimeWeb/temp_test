// components/SuperadminDataOverviewMain.tsx
// RESPONSIBILITY: Root client orchestrator for Superadmin Data Overview. Owns layout, toolbars and modals; no direct fetch calls.
'use client';

import React from 'react';
import { Database, Play, AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSuperadminDataOverview } from '@/app/frontend_superadmin/superadmin_data/data_overview/hooks/useSuperadminDataOverview';
import { SuperadminDataOverviewKpis } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewKpis';
import { SuperadminDataOverviewRpoRtoGauges } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewRpoRtoGauges';
import { SuperadminDataOverviewStorageBreakdown } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewStorageBreakdown';
import { SuperadminDataOverviewActivityFeed } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewActivityFeed';
import { SuperadminDataOverviewQuickBackupModal } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewQuickBackupModal';
import { SuperadminDataOverviewSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewSkeleton';
import { SuperadminDataOverviewEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewEmptyState';
import SuperadminDataOverviewSectionBoundary from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewSectionBoundary';

export function SuperadminDataOverviewMain() {
  const t = useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY');
  const {
    metrics,
    rpoRto,
    activities,
    storage,
    isLoading,
    isError,
    errorMessage,
    refetch,
    isQuickBackupModalOpen,
    isSimulatingDrill,
    activityFilter,
    openQuickBackupModal,
    closeQuickBackupModal,
    setActivityFilter,
    triggerQuickBackup,
    isSubmittingQuickBackup,
    handleSimulateSandboxDrill,
    handleDownloadBackup,
  } = useSuperadminDataOverview();

  if (isLoading && !isQuickBackupModalOpen) {
    return <SuperadminDataOverviewSkeleton />;
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="p-6 rounded-xl border border-border bg-danger-bg text-danger-text space-y-3"
        data-testid="data_overview-error"
      >
        <div className="flex items-center gap-2 font-bold text-sm">
          <AlertCircle size={18} aria-hidden="true" />
          {t('ERR_TITLE')}
        </div>
        <p className="text-xs text-danger-text">{t('ERR_BODY')}</p>
        <button
          type="button"
          onClick={refetch}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-danger hover:opacity-90 text-on-danger motion-safe:transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RefreshCw size={12} aria-hidden="true" />
          {t('ERR_RETRY')}
        </button>
      </div>
    );
  }

  if (!metrics && (!activities || activities.length === 0)) {
    return <SuperadminDataOverviewEmptyState onTriggerBackup={openQuickBackupModal} />;
  }

  return (
    <div className="space-y-6" data-testid="superadmin_data_overview-main">
      {/* ── Top Header Toolbar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div className="flex items-center gap-3">
          <span className="p-2.5 rounded-xl bg-purple-bg text-purple-text">
            <Database size={24} aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-text-primary flex flex-wrap items-center gap-2">
              {t('TITLE')}
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-bg text-purple-text font-bold">
                {t('BADGE')}
              </span>
            </h1>
            <p className="text-xs text-text-secondary mt-0.5">
              {t('SUBTITLE')}
            </p>
          </div>
        </div>

        {/* ── Quick Action Buttons ── */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => refetch()}
            className="min-h-11 group inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border border-border bg-surface hover:bg-surface-hover text-text-primary motion-safe:transition-all motion-safe:duration-300 shadow-card motion-safe:active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="data_overview-top-refresh-btn"
            title={t('REFRESH_TITLE')}
          >
            <span className="p-1 rounded-md bg-card text-text-secondary border border-border motion-safe:group-hover:rotate-180 motion-safe:transition-transform motion-safe:duration-500">
              <RefreshCw size={13} aria-hidden="true" />
            </span>
            <span>{t('REFRESH')}</span>
          </button>

          <button
            type="button"
            onClick={openQuickBackupModal}
            className="min-h-11 group inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all motion-safe:duration-200 shadow-card motion-safe:hover:scale-[1.01] motion-safe:active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="data_overview-top-backup-btn"
          >
            <span className="p-1 rounded-md bg-surface text-text-primary border border-border motion-safe:group-hover:scale-110 motion-safe:transition-transform">
              <Play size={13} className="fill-current" aria-hidden="true" />
            </span>
            <span>{t('TRIGGER_SNAPSHOT')}</span>
          </button>
        </div>
      </div>

      {/* ── 1. KPI Metric Cards ── */}
      <SuperadminDataOverviewSectionBoundary title={t('SECTION_KPI_ERROR')}>
        <SuperadminDataOverviewKpis metrics={metrics} />
      </SuperadminDataOverviewSectionBoundary>

      {/* ── 2. RPO / RTO Deep Verification Gauges ── */}
      <SuperadminDataOverviewSectionBoundary title={t('SECTION_GAUGES_ERROR')}>
        <SuperadminDataOverviewRpoRtoGauges
          rpoRto={rpoRto}
          onSimulateDrill={handleSimulateSandboxDrill}
          isSimulatingDrill={isSimulatingDrill}
        />
      </SuperadminDataOverviewSectionBoundary>

      {/* ── 3. Multi-Cloud Storage Allocation ── */}
      <SuperadminDataOverviewSectionBoundary title={t('SECTION_STORAGE_ERROR')}>
        <SuperadminDataOverviewStorageBreakdown storage={storage} />
      </SuperadminDataOverviewSectionBoundary>

      {/* ── 4. Recent Operations Activity Feed ── */}
      <SuperadminDataOverviewSectionBoundary title={t('SECTION_ACTIVITY_ERROR')}>
        <SuperadminDataOverviewActivityFeed
          activities={activities}
          currentFilter={activityFilter}
          onFilterChange={setActivityFilter}
          onDownloadBackup={handleDownloadBackup}
        />
      </SuperadminDataOverviewSectionBoundary>

      {/* ── Quick Backup Modal ── */}
      <SuperadminDataOverviewQuickBackupModal
        isOpen={isQuickBackupModalOpen}
        onClose={closeQuickBackupModal}
        onSubmit={triggerQuickBackup}
        isSubmitting={isSubmittingQuickBackup}
      />
    </div>
  );
}
