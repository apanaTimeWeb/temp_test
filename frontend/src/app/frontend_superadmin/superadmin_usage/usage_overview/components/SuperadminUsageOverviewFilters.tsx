// RESPONSIBILITY: Render search, plan filter, and category tabs for usage overview table.
import React from 'react';
import { RefreshCw, Search, RotateCcw } from 'lucide-react';
import { useSuperadminUsageOverviewStore } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/state/useSuperadminUsageOverviewStore';
import { USAGE_CATEGORY_TABS } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/constants/SuperadminUsageOverviewConstants';
import type { QuotaSeverity } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/types/SuperadminUsageOverviewTypes';

interface SuperadminUsageOverviewFiltersProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
  availablePlans?: string[];
}

export function SuperadminUsageOverviewFilters({
  onRefresh,
  isRefreshing,
  availablePlans = [],
}: SuperadminUsageOverviewFiltersProps = {}) {
  const {
    search,
    planTier,
    severity,
    categoryTab,
    setSearch,
    setPlanTier,
    setSeverity,
    setCategoryTab,
    resetFilters,
  } = useSuperadminUsageOverviewStore();

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3.5">
      {/* ── Category Segmented Control ── */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3">
        {USAGE_CATEGORY_TABS.map((tab) => {
          const isActive = categoryTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryTab(tab.id as typeof categoryTab)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold motion-safe:transition-all motion-safe:duration-200 cursor-pointer ${
                isActive
                  ? 'bg-primary text-on-primary shadow-md motion-safe:scale-[1.02]'
                  : 'bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── Search and Dropdown Controls ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-secondary" />
          <input id="sup-usage-overview-filters-search" name="sup-usage-overview-filters-search" maxLength={100}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search library name or plan..."
            className="w-full rounded-xl border border-border bg-input pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-focus-ring focus:border-border-focus motion-safe:transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select id="sup-usage-overview-filters-plan-tier" name="sup-usage-overview-filters-plan-tier"
            aria-label="Filter by plan tier"
            value={planTier}
            onChange={(e) => setPlanTier(e.target.value)}
            className="rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <option value="ALL">All Plan Tiers</option>
            {availablePlans.map((planName) => (
              <option key={planName} value={planName}>
                {planName}
              </option>
            ))}
          </select>

          <select id="sup-usage-overview-filters-severity" name="sup-usage-overview-filters-severity"
            aria-label="Filter by quota severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as 'ALL' | QuotaSeverity)}
            className="rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <option value="ALL">All Severities</option>
            <option value="NORMAL">Normal (&lt;80%)</option>
            <option value="WARNING_80">Warning (80%+)</option>
            <option value="CRITICAL_90">Critical (90%+)</option>
            <option value="EXCEEDED_100">Exceeded (100%)</option>
          </select>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Refresh Usage Telemetry"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={resetFilters}
            title="Reset Filters"
            className="rounded-xl border border-border bg-surface p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer motion-safe:active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}