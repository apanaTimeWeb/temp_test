// components/SuperadminDataOverviewMain.tsx
// RESPONSIBILITY: Root client orchestrator for Superadmin Data Overview. Owns layout, toolbars and modals; no direct fetch calls.
'use client';

import React from 'react';
import { Database, Play, RotateCcw, AlertCircle, RefreshCw } from 'lucide-react';
import { useSuperadminDataOverview } from '@/app/frontend_superadmin/superadmin_data/data_overview/hooks/useSuperadminDataOverview';
import { SuperadminDataOverviewKpis } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewKpis';
import { SuperadminDataOverviewRpoRtoGauges } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewRpoRtoGauges';
import { SuperadminDataOverviewStorageBreakdown } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewStorageBreakdown';
import { SuperadminDataOverviewActivityFeed } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewActivityFeed';
import { SuperadminDataOverviewQuickBackupModal } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewQuickBackupModal';
import { SuperadminDataOverviewSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewSkeleton';
import { SuperadminDataOverviewEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewEmptyState';

export function SuperadminDataOverviewMain() {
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
  } = useSuperadminDataOverview();

  if (isLoading) {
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
          <AlertCircle size={18} />
          Failed to load Disaster Recovery metrics
        </div>
        <p className="text-xs text-danger-text">{errorMessage || 'An unexpected error occurred while communicating with DR orchestrator.'}</p>
        <button
          type="button"
          onClick={refetch}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-danger hover:opacity-90 text-on-danger motion-safe:transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RefreshCw size={12} />
          Retry Connection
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
            <Database size={24} />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-text-primary flex flex-wrap items-center gap-2">
              Disaster Recovery & Data Health Cockpit
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-bg text-purple-text font-bold">
                Tier-4 Platform Resiliency
              </span>
            </h1>
            <p className="text-xs text-text-secondary mt-0.5">
              Continuous WAL replication, point-in-time RPO/RTO verification, and tenant-isolated restoration
            </p>
          </div>
        </div>

        {/* ── Quick Action Buttons ── */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => refetch()}
            className="group inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border border-border bg-surface hover:bg-surface-hover text-text-primary motion-safe:transition-all motion-safe:duration-300 shadow-card motion-safe:active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="data_overview-top-refresh-btn"
            title="Refresh DR status"
          >
            <span className="p-1 rounded-md bg-card text-text-secondary border border-border motion-safe:group-hover:rotate-180 motion-safe:transition-transform motion-safe:duration-500">
              <RefreshCw size={13} />
            </span>
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={openQuickBackupModal}
            className="group inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all motion-safe:duration-200 shadow-card motion-safe:hover:scale-[1.01] motion-safe:active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="data_overview-top-backup-btn"
          >
            <span className="p-1 rounded-md bg-surface/20 text-on-primary border border-border/30 motion-safe:group-hover:scale-110 motion-safe:transition-transform">
              <Play size={13} className="fill-current" />
            </span>
            <span>Trigger Instant Snapshot</span>
          </button>
        </div>
      </div>

      {/* ── 1. KPI Metric Cards ── */}
      <SuperadminDataOverviewKpis metrics={metrics} />

      {/* ── 2. RPO / RTO Deep Verification Gauges ── */}
      <SuperadminDataOverviewRpoRtoGauges
        rpoRto={rpoRto}
        onSimulateDrill={handleSimulateSandboxDrill}
        isSimulatingDrill={isSimulatingDrill}
      />

      {/* ── 3. Multi-Cloud Storage Allocation ── */}
      <SuperadminDataOverviewStorageBreakdown storage={storage} />

      {/* ── 4. Recent Operations Activity Feed ── */}
      <SuperadminDataOverviewActivityFeed
        activities={activities}
        currentFilter={activityFilter}
        onFilterChange={setActivityFilter}
      />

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
