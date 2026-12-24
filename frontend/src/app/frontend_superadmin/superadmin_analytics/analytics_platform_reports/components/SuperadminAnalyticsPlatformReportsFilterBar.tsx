'use client';
// RESPONSIBILITY: Filter bar and search interface for Superadmin Platform Reports.

import React from 'react';
import { Search, X, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminAnalyticsPlatformReportsFilters } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';
import {
  PLATFORM_ACCOUNT_STATUSES,
  PLATFORM_PAYMENT_STATUSES,
  PLATFORM_REPORTS_DATE_RANGES,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/constants/SuperadminAnalyticsPlatformReportsConstants';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface Props {
  filters: SuperadminAnalyticsPlatformReportsFilters;
  searchInput: string;
  onSearchChange: (text: string) => void;
  onFilterChange: (key: keyof SuperadminAnalyticsPlatformReportsFilters, val: unknown) => void;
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

export function SuperadminAnalyticsPlatformReportsFilterBar({
  filters,
  searchInput,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  filterOptions,
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_PLATFORM_REPORTS');
  const libraries = filterOptions?.libraries ?? [];
  const branches = filterOptions?.branches ?? [];
  const plans = filterOptions?.plans ?? [];
  const statuses = filterOptions?.statuses ?? [...PLATFORM_ACCOUNT_STATUSES];
  const paymentStatuses = filterOptions?.paymentStatuses ?? [...PLATFORM_PAYMENT_STATUSES];
  const admins = filterOptions?.admins ?? [];

  const statusKeyMap: Readonly<Record<string, string>> = {
    ACTIVE: 'STATUS_LABEL_ACTIVE',
    SUSPENDED: 'STATUS_LABEL_SUSPENDED',
    INACTIVE: 'STATUS_LABEL_INACTIVE',
    CHURNED: 'STATUS_LABEL_CHURNED',
    TRIAL: 'STATUS_LABEL_TRIAL',
    DRAFT: 'STATUS_LABEL_DRAFT',
    MAINTENANCE: 'STATUS_LABEL_MAINTENANCE',
  };
  const paymentKeyMap: Readonly<Record<string, string>> = {
    PAID: 'PAYMENT_LABEL_PAID',
    PENDING: 'PAYMENT_LABEL_PENDING',
    FAILED: 'PAYMENT_LABEL_FAILED',
    OVERDUE: 'PAYMENT_LABEL_OVERDUE',
  };
  const statusLabel = (s: string) => {
    const key = statusKeyMap[s.toUpperCase()];
    return key ? t(key) : s;
  };
  const paymentLabel = (p: string) => {
    const key = paymentKeyMap[p.toUpperCase()];
    return key ? t(key) : p;
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-card space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-0 max-w-lg">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" aria-hidden="true" />
          <input
            id="platform-reports-search"
            name="searchQuery"
            maxLength={100}
            type="text"
            placeholder={t('FILTER_SEARCH_PLACEHOLDER')}
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full min-h-[44px] pl-9 pr-11 py-2.5 rounded-xl border border-border bg-input text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus"
            aria-label={t('FILTER_SEARCH_ARIA')}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
              aria-label={t('FILTER_CLEAR_ARIA')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Action Controls: Reset */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-border bg-input text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 shadow-card"
            aria-label={t('FILTER_RESET_ARIA')}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>{t('FILTER_RESET')}</span>
          </button>
        </div>
      </div>

      {/* Structured Filter Selectors */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 pt-3 border-t border-border">
        {/* 1. Date Range */}
        <label htmlFor="platform-reports-date-range" className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
          <span>{t('FILTER_DATE_RANGE')}</span>
          <select
            id="platform-reports-date-range"
            name="dateRange"
            value={filters.dateRange}
            onChange={(e) => onFilterChange('dateRange', e.target.value)}
            className="min-h-[44px] py-1.5 px-2 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
          >
            {PLATFORM_REPORTS_DATE_RANGES.map((d) => (
              <option key={d.value} value={d.value} className="bg-popover text-text-primary">
                {t(d.labelKey)}
              </option>
            ))}
          </select>
        </label>

        {/* 2. Library */}
        <div className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
          <span>{t('FILTER_LIBRARY')}</span>
          <SearchableCombobox
            options={[
              { value: 'ALL', label: t('FILTER_ALL_LIBRARIES') },
              ...libraries.map((lib): ComboboxOption => ({ value: lib.id, label: lib.name })),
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
        <div className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
          <span>{t('FILTER_BRANCH')}</span>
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
        <label htmlFor="platform-reports-plan" className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
          <span>{t('FILTER_PLAN')}</span>
          <select
            id="platform-reports-plan"
            name="plan"
            value={filters.plan}
            onChange={(e) => onFilterChange('plan', e.target.value)}
            className="min-h-[44px] py-1.5 px-2 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">{t('FILTER_ALL_PLANS')}</option>
            {plans.map((p) => (
              <option key={p} value={p} className="bg-popover text-text-primary">
                {p}
              </option>
            ))}
          </select>
        </label>

        {/* 5. Status */}
        <label htmlFor="platform-reports-status" className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
          <span>{t('FILTER_STATUS')}</span>
          <select
            id="platform-reports-status"
            name="status"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="min-h-[44px] py-1.5 px-2 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">{t('FILTER_ALL_STATUSES')}</option>
            {statuses.map((s) => (
              <option key={s} value={s} className="bg-popover text-text-primary">
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </label>

        {/* 6. Admin */}
        <div className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
          <span>{t('FILTER_ADMIN')}</span>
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
        <label htmlFor="platform-reports-payment-status" className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
          <span>{t('FILTER_PAYMENT')}</span>
          <select
            id="platform-reports-payment-status"
            name="paymentStatus"
            value={filters.paymentStatus}
            onChange={(e) => onFilterChange('paymentStatus', e.target.value)}
            className="min-h-[44px] py-1.5 px-2 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">{t('FILTER_ALL_PAYMENTS')}</option>
            {paymentStatuses.map((ps) => (
              <option key={ps} value={ps} className="bg-popover text-text-primary">
                {paymentLabel(ps)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
