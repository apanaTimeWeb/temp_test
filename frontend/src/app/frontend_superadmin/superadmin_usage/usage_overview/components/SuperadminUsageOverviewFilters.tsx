// RESPONSIBILITY: Render search, plan filter, and category tabs for usage overview table.
import React from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { useSuperadminUsageOverviewStore } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/state/useSuperadminUsageOverviewStore';
import { USAGE_CATEGORY_TABS } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/constants/SuperadminUsageOverviewConstants';

export function SuperadminUsageOverviewFilters() {
  const {
    search,
    planTier,
    categoryTab,
    setSearch,
    setPlanTier,
    setCategoryTab,
    resetFilters,
  } = useSuperadminUsageOverviewStore();

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card space-y-3.5">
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
                  ? 'bg-primary text-on-primary shadow-md scale-[1.02]'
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
          <input maxLength={100}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search library name or plan..."
            className="w-full rounded-xl border border-border bg-input pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-focus-ring focus:border-border-focus motion-safe:transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={planTier}
            onChange={(e) => setPlanTier(e.target.value)}
            className="rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <option value="ALL">All Plan Tiers</option>
            <option value="Basic">Basic Plan</option>
            <option value="Pro">Pro Plan</option>
            <option value="Enterprise">Enterprise Plan</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            title="Reset Filters"
            className="rounded-xl border border-border bg-surface p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}