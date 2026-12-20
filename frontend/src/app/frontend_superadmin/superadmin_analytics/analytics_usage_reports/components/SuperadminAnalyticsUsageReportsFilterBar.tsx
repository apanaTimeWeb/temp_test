'use client';
// RESPONSIBILITY: Filter bar and search interface for Superadmin Usage Reports.
// CONTROLS: 7 Required Filters (Date Range, Library, Branch, Plan, Status, Admin, Payment Status) + Search.

import React from 'react';
import { Search, X, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminAnalyticsUsageReportsFilters } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';
import {
  USAGE_FALLBACK_PAYMENT_STATUSES,
  USAGE_FALLBACK_STATUSES,
  USAGE_REPORTS_DATE_RANGES,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/constants/SuperadminAnalyticsUsageReportsConstants';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface Props {
  filters: SuperadminAnalyticsUsageReportsFilters;
  searchInput: string;
  onSearchChange: (text: string) => void;
  onFilterChange: (key: keyof SuperadminAnalyticsUsageReportsFilters, val: unknown) => void;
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

export function SuperadminAnalyticsUsageReportsFilterBar({
  filters,
  searchInput,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  filterOptions,
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_USAGE_REPORTS');
  const libraries = filterOptions?.libraries ?? [];
  const branches = filterOptions?.branches ?? [];
  const plans = filterOptions?.plans ?? [];
  const statuses = filterOptions?.statuses ?? [...USAGE_FALLBACK_STATUSES];
  const paymentStatuses = filterOptions?.paymentStatuses ?? [...USAGE_FALLBACK_PAYMENT_STATUSES];
  const admins = filterOptions?.admins ?? [];

  return (
    <div
      className="p-4 sm:p-5 rounded-2xl border border-border bg-card space-y-4 shadow-card"
      data-testid="usage-reports-filter-bar"
    >
      {/* ── Search & Action Row ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input maxLength={100}
            type="text"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('FILTER_SEARCH_PLACEHOLDER')}
            aria-label={t('FILTER_SEARCH_ARIA')}
            data-testid="usage-search-input"
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus motion-safe:transition-all"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-text-secondary hover:text-text-primary cursor-pointer"
              aria-label={t('FILTER_CLEAR_ARIA')}
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-border bg-input text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 shadow-card"
            title={t('FILTER_RESET_TITLE')}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>{t('FILTER_RESET')}</span>
          </button>
        </div>
      </div>

      {/* ── 7 Filter Select Dropdowns ── */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-3 border-t border-border">
        {/* 1. Date Range */}
        <div className="space-y-1">
          <label htmlFor="usage-filter-date-range" className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('FILTER_DATE_RANGE')}</label>
          <select
            id="usage-filter-date-range"
            value={filters.dateRange}
            onChange={(e) => onFilterChange('dateRange', e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            {USAGE_REPORTS_DATE_RANGES.map((d) => (
              <option key={d.value} value={d.value} className="bg-popover text-text-primary">{t(d.labelKey)}</option>
            ))}
          </select>
        </div>

        {/* 2. Library */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('FILTER_LIBRARY')}</label>
          <SearchableCombobox
            options={[
              { value: 'ALL', label: t('FILTER_ALL_LIBRARIES') },
              ...libraries.map((l): ComboboxOption => ({ value: l.id, label: l.name })),
            ]}
            value={filters.libraryId}
            onChange={(val) => onFilterChange('libraryId', val)}
            placeholder={t('FILTER_ALL_LIBRARIES')}
            searchPlaceholder={t('FILTER_SEARCH_LIBRARY')}
            clearable={false}
            countLabel={t('FILTER_COUNT_LIBRARIES')}
          />
        </div>

        {/* 3. Branch */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('FILTER_BRANCH')}</label>
          <SearchableCombobox
            options={[
              { value: 'ALL', label: t('FILTER_ALL_BRANCHES') },
              ...branches.map((b): ComboboxOption => ({ value: b.id, label: b.name })),
            ]}
            value={filters.branchId}
            onChange={(val) => onFilterChange('branchId', val)}
            placeholder={t('FILTER_ALL_BRANCHES')}
            searchPlaceholder={t('FILTER_SEARCH_BRANCH')}
            clearable={false}
            countLabel={t('FILTER_COUNT_BRANCHES')}
          />
        </div>

        {/* 4. Plan */}
        <div className="space-y-1">
          <label htmlFor="usage-filter-plan" className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('FILTER_PLAN')}</label>
          <select
            id="usage-filter-plan"
            value={filters.plan}
            onChange={(e) => onFilterChange('plan', e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">{t('FILTER_ALL_PLANS')}</option>
            {plans.filter((p) => p !== 'ALL').map((p) => (
              <option key={p} value={p} className="bg-popover text-text-primary">{p}</option>
            ))}
          </select>
        </div>

        {/* 5. Status */}
        <div className="space-y-1">
          <label htmlFor="usage-filter-status" className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('FILTER_STATUS')}</label>
          <select
            id="usage-filter-status"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">{t('FILTER_ALL_STATUSES')}</option>
            {statuses.filter((s) => s !== 'ALL').map((s) => (
              <option key={s} value={s} className="bg-popover text-text-primary">{s}</option>
            ))}
          </select>
        </div>

        {/* 6. Admin */}
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('FILTER_ADMIN')}</label>
          <SearchableCombobox
            options={[
              { value: 'ALL', label: t('FILTER_ALL_ADMINS') },
              ...admins.map((a): ComboboxOption => ({ value: a.id, label: a.name })),
            ]}
            value={filters.adminId}
            onChange={(val) => onFilterChange('adminId', val)}
            placeholder={t('FILTER_ALL_ADMINS')}
            searchPlaceholder={t('FILTER_SEARCH_ADMIN')}
            clearable={false}
            countLabel={t('FILTER_COUNT_ADMINS')}
          />
        </div>

        {/* 7. Payment Status */}
        <div className="space-y-1">
          <label htmlFor="usage-filter-payment" className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('FILTER_PAYMENT')}</label>
          <select
            id="usage-filter-payment"
            value={filters.paymentStatus}
            onChange={(e) => onFilterChange('paymentStatus', e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">{t('FILTER_ALL_PAYMENTS')}</option>
            {paymentStatuses.filter((ps) => ps !== 'ALL').map((ps) => (
              <option key={ps} value={ps} className="bg-popover text-text-primary">{ps}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
