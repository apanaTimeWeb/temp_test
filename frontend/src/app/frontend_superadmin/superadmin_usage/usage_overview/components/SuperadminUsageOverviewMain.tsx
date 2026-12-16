'use client';
// RESPONSIBILITY: Orchestrates layout and child components for Usage & Limit Monitoring overview. No direct fetch calls.
import React from 'react';
import { SuperadminUsageOverviewOverageBanner } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/components/SuperadminUsageOverviewOverageBanner';
import { SuperadminUsageOverviewKpiCards } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/components/SuperadminUsageOverviewKpiCards';
import { SuperadminUsageOverviewFilters } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/components/SuperadminUsageOverviewFilters';
import { SuperadminUsageOverviewTable } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/components/SuperadminUsageOverviewTable';
import { SuperadminUsageOverviewDetailDrawer } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/components/SuperadminUsageOverviewDetailDrawer';
import { SuperadminUsageOverviewEmptyState } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/components/SuperadminUsageOverviewEmptyState';
import { useSuperadminUsageOverviewList } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/hooks/useSuperadminUsageOverviewList';
import { useSuperadminUsageOverviewDetail } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/hooks/useSuperadminUsageOverviewDetail';
import { useSuperadminUsageOverviewStore } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/state/useSuperadminUsageOverviewStore';

export default function SuperadminUsageOverviewMain() {
  const { libraries, total, summary, isPending, isFetching, isError, refetch } = useSuperadminUsageOverviewList();
  const {
    page,
    pageSize,
    setPage,
    setPageSize,
    selectedLibraryId,
    isDetailDrawerOpen,
    openDetailDrawer,
    closeDetailDrawer,
    resetFilters,
  } = useSuperadminUsageOverviewStore();

  const { data: selectedLibrary } = useSuperadminUsageOverviewDetail(selectedLibraryId);

  return (
    <div className="space-y-6">
      {isError && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <span>Failed to load usage & limit monitoring telemetry.</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="shrink-0 rounded-lg border border-danger-border bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── 1. Policy & Overage Notice Banner ── */}
      <SuperadminUsageOverviewOverageBanner
        exceededCount={summary?.exceededLibrariesCount ?? 0}
        pendingRequestsCount={summary?.pendingRequestsCount ?? 0}
      />

      {/* ── 2. Global Resource Consumption Meters ── */}
      <SuperadminUsageOverviewKpiCards summary={summary} />

      {/* ── 3. Filters & Category Navigation ── */}
      <div className="space-y-4">
        <SuperadminUsageOverviewFilters
          onRefresh={refetch}
          isRefreshing={isFetching && !isPending}
        />

        {/* ── 4. Main Quota Consumption Table / Empty State ── */}
        {isPending ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center text-xs text-text-secondary">
            Loading real-time resource telemetry across libraries...
          </div>
        ) : libraries.length === 0 ? (
          <SuperadminUsageOverviewEmptyState onReset={resetFilters} />
        ) : (
          <SuperadminUsageOverviewTable
            libraries={libraries}
            page={page}
            pageSize={pageSize}
            totalItems={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            onSelectLibrary={openDetailDrawer}
          />
        )}
      </div>

      {/* ── 5. Granular 12-Resource Inspection Drawer ── */}
      <SuperadminUsageOverviewDetailDrawer
        library={selectedLibrary ?? libraries.find((l) => l.id === selectedLibraryId) ?? null}
        isOpen={isDetailDrawerOpen}
        onClose={closeDetailDrawer}
      />
    </div>
  );
}
