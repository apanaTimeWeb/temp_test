'use client';
// RESPONSIBILITY: Filter bar and search interface for Superadmin Security Reports.
// CONTROLS: 7 Required Filters (Date Range, Library, Branch, Plan, Status, Admin, Payment Status) + Search.

import React from 'react';
import { Search, X, RotateCcw } from 'lucide-react';
import type { SuperadminAnalyticsSecurityReportsFilters } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/types/SuperadminAnalyticsSecurityReportsTypes';
import {
  SECURITY_REPORTS_DATE_RANGES,
  SECURITY_PLAN_OPTIONS,
  SECURITY_STATUS_OPTIONS,
  SECURITY_PAYMENT_STATUS_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/constants/SuperadminAnalyticsSecurityReportsConstants';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface Props {
  filters: SuperadminAnalyticsSecurityReportsFilters;
  searchInput: string;
  onSearchChange: (text: string) => void;
  onFilterChange: (key: keyof SuperadminAnalyticsSecurityReportsFilters, val: unknown) => void;
  onResetFilters: () => void;
  onOpenExport?: () => void;
  filterOptions?: {
    libraries: Array<{ id: string; name: string }>;
    branches: Array<{ id: string; name: string }>;
    plans: string[];
    statuses: string[];
    paymentStatuses: string[];
    admins: Array<{ id: string; name: string }>;
  };
}

export function SuperadminAnalyticsSecurityReportsFilterBar({
  filters,
  searchInput,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  filterOptions,
}: Props) {
  const libraries = filterOptions?.libraries ?? [];
  const branches = filterOptions?.branches ?? [];
  const plans = filterOptions?.plans ?? (SECURITY_PLAN_OPTIONS as unknown as string[]);
  const statuses = filterOptions?.statuses ?? (SECURITY_STATUS_OPTIONS as unknown as string[]);
  const paymentStatuses = filterOptions?.paymentStatuses ?? (SECURITY_PAYMENT_STATUS_OPTIONS as unknown as string[]);
  const admins = filterOptions?.admins ?? [];

  return (
    <div
      className="p-4 sm:p-5 rounded-2xl border border-border bg-card space-y-4 shadow-card"
      data-testid="security-reports-filter-bar"
    >
      {/* ── Search & Action Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input maxLength={100}
            type="text"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by event, IP, user email, library name..."
            data-testid="security-search-input"
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus motion-safe:transition-all"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-text-secondary hover:text-text-primary cursor-pointer"
              aria-label="Clear search input"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-border bg-input text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 shadow-card"
            title="Reset all filters"
          >
            <RotateCcw size={13} />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>

      {/* ── 7 Filter Select Dropdowns ── */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-3 border-t border-border">
        {/* 1. Date Range */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">Date Range</label>
          <select
            value={filters.dateRange}
            onChange={(e) => onFilterChange('dateRange', e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            {SECURITY_REPORTS_DATE_RANGES.map((d) => (
              <option key={d.value} value={d.value} className="bg-popover text-text-primary">{d.label}</option>
            ))}
          </select>
        </div>

        {/* 2. Library */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">Library</label>
          <SearchableCombobox
            options={[
              { value: 'ALL', label: 'All Libraries' },
              ...libraries.map((l): ComboboxOption => ({ value: l.id, label: l.name })),
            ]}
            value={filters.libraryId}
            onChange={(val) => onFilterChange('libraryId', val)}
            placeholder="All Libraries"
            searchPlaceholder="Search library..."
            clearable={false}
            countLabel="libraries"
          />
        </div>

        {/* 3. Branch */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">Branch</label>
          <SearchableCombobox
            options={[
              { value: 'ALL', label: 'All Branches' },
              ...branches.map((b): ComboboxOption => ({ value: b.id, label: b.name })),
            ]}
            value={filters.branchId}
            onChange={(val) => onFilterChange('branchId', val)}
            placeholder="All Branches"
            searchPlaceholder="Search branch..."
            clearable={false}
            countLabel="branches"
          />
        </div>

        {/* 4. Plan */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">Plan</label>
          <select
            value={filters.plan}
            onChange={(e) => onFilterChange('plan', e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">All Plans</option>
            {plans.filter((p) => p !== 'ALL').map((p) => (
              <option key={p} value={p} className="bg-popover text-text-primary">{p}</option>
            ))}
          </select>
        </div>

        {/* 5. Status */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">Status</label>
          <select
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">All Statuses</option>
            {statuses.filter((s) => s !== 'ALL').map((s) => (
              <option key={s} value={s} className="bg-popover text-text-primary">{s}</option>
            ))}
          </select>
        </div>

        {/* 6. Admin */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">Admin</label>
          <SearchableCombobox
            options={[
              { value: 'ALL', label: 'All Admins' },
              ...admins.map((a): ComboboxOption => ({ value: a.id, label: a.name })),
            ]}
            value={filters.adminId}
            onChange={(val) => onFilterChange('adminId', val)}
            placeholder="All Admins"
            searchPlaceholder="Search admin..."
            clearable={false}
            countLabel="admins"
          />
        </div>

        {/* 7. Payment Status */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">Payment</label>
          <select
            value={filters.paymentStatus}
            onChange={(e) => onFilterChange('paymentStatus', e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">All Payments</option>
            {paymentStatuses.filter((ps) => ps !== 'ALL').map((ps) => (
              <option key={ps} value={ps} className="bg-popover text-text-primary">{ps}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
