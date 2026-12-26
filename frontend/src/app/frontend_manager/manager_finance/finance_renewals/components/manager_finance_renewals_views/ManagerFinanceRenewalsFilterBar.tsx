'use client';

import { MANAGER_FINANCE_RENEWAL_FILTERS } from '@/app/frontend_manager/manager_finance/finance_renewals/constants/ManagerFinanceRenewalsRenewalConstants';
import type { FilterType } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsComponentTypes';
import { Search, X } from 'lucide-react';
import { useId } from 'react';

export interface ManagerFinanceRenewalsFilterBarProps {
  filter: FilterType;
  onFilterChange: (filter: string) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  shiftFilter: string;
  onShiftFilterChange: (s: string) => void;
  planFilter: string;
  onPlanFilterChange: (p: string) => void;
  dueFilter: string;
  onDueFilterChange: (d: string) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  searchedCount: number;
  totalVisibleCount: number;
  tManagerUi: (k: string) => string;
}

export default function ManagerFinanceRenewalsFilterBar({
  filter,
  onFilterChange,
  searchQuery,
  onSearchQueryChange,
  shiftFilter,
  onShiftFilterChange,
  planFilter,
  onPlanFilterChange,
  dueFilter,
  onDueFilterChange,
  onResetFilters,
  hasActiveFilters,
  searchedCount,
  totalVisibleCount,
  tManagerUi,
}: ManagerFinanceRenewalsFilterBarProps) {
  const searchId = useId();
  const countId = useId();
  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap items-center">
        {MANAGER_FINANCE_RENEWAL_FILTERS.map((f) => (
          <button
            type="button"
            key={f.value}
            onClick={() => onFilterChange(f.value)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 ${filter === f.value ? 'bg-primary text-on-primary shadow-sm' : 'bg-card border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'}`}
          >
            {f.emoji} {tManagerUi(f.labelKey)}
          </button>
        ))}
      </div>

      <div className="p-3 rounded-xl bg-surface border border-border flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
        <div className="relative w-full sm:w-56">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input maxLength={100}
            id={searchId}
            name="searchQuery"
            type="text"
            aria-label="Search student, smart ID, or plan"
            aria-describedby={countId}
            placeholder="Search student, smart ID, or plan..."
            className="mgr-input !pl-10 !pr-11 text-xs w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchQueryChange('')}
              aria-label="Clear search"
              className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          id="renewals-shift-filter"
          name="shiftFilter"
          aria-label="Filter by Shift"
          value={shiftFilter}
          onChange={(e) => onShiftFilterChange(e.target.value)}
          className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-medium text-text-primary hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm cursor-pointer min-w-[110px]"
        >
          <option value="all">All Shifts</option>
          <option value="Morning">Morning</option>
          <option value="Afternoon">Afternoon</option>
          <option value="Evening">Evening</option>
          <option value="Night">Night</option>
          <option value="Full Day">Full Day</option>
        </select>

        <select
          id="renewals-plan-filter"
          name="planFilter"
          aria-label="Filter by Plan"
          value={planFilter}
          onChange={(e) => onPlanFilterChange(e.target.value)}
          className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-medium text-text-primary hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm cursor-pointer min-w-[110px]"
        >
          <option value="all">All Plans</option>
          <option value="Basic">Basic</option>
          <option value="Premium">Premium</option>
          <option value="Elite">Elite</option>
        </select>

        <select
          id="renewals-due-filter"
          name="dueFilter"
          aria-label="Filter by Balance Due"
          value={dueFilter}
          onChange={(e) => onDueFilterChange(e.target.value)}
          className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-medium text-text-primary hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm cursor-pointer min-w-[110px]"
        >
          <option value="all">All Dues</option>
          <option value="due_only">Has Due Balance</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            title="Reset all filters"
          >
            <X size={13} /> Reset
          </button>
        )}
        </div>

        <span id={countId} className="mgr-badge mgr-badge--info font-mono text-xs shrink-0">
          {searchedCount} of {totalVisibleCount}
        </span>
      </div>
    </div>
  );
}

