'use client';
// RESPONSIBILITY: Filter bar and search interface for Superadmin Billing Reports.

import React from 'react';
import { Search, X, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminAnalyticsBillingReportsFilters } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';
import {
  BILLING_PAYMENT_STATUSES,
  BILLING_REPORTS_DATE_RANGES,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/constants/SuperadminAnalyticsBillingReportsConstants';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface Props {
  filters: SuperadminAnalyticsBillingReportsFilters;
  searchInput: string;
  onSearchChange: (text: string) => void;
  onFilterChange: (key: keyof SuperadminAnalyticsBillingReportsFilters, val: unknown) => void;
  onResetFilters: () => void;
  onOpenExport?: () => void;
  filterOptions?: {
    libraries: Array<{ id: string; name: string }>;
    branches: Array<{ id: string; name: string }>;
    plans: string[];
    paymentStatuses: string[];
    admins: Array<{ id: string; name: string }>;
  };
}

export function SuperadminAnalyticsBillingReportsFilterBar({
  filters,
  searchInput,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  filterOptions,
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_BILLING_REPORTS');
  const libraries = filterOptions?.libraries ?? [];
  const branches = filterOptions?.branches ?? [];
  const plans = filterOptions?.plans ?? [];
  const paymentStatuses = filterOptions?.paymentStatuses ?? [...BILLING_PAYMENT_STATUSES];
  const admins = filterOptions?.admins ?? [];

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card space-y-4 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-0 max-w-lg">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input
            id="billing-reports-search"
            name="searchQuery"
            maxLength={100}
            type="text"
            placeholder={t('FILTER_SEARCH_PLACEHOLDER')}
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-border bg-input text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus"
            aria-label={t('FILTER_SEARCH_ARIA')}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-border bg-input text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 shadow-card"
            aria-label={t('FILTER_RESET_ARIA')}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>{t('FILTER_RESET')}</span>
          </button>
        </div>
      </div>

      {/* 7 Structured Filter Selectors */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 pt-3 border-t border-border">
        {/* 1. Date Range */}
        <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
          <span>{t('FILTER_DATE_RANGE')}</span>
          <select
            id="billing-reports-date-range"
            name="dateRange"
            value={filters.dateRange}
            onChange={(e) => onFilterChange('dateRange', e.target.value)}
            className="py-1.5 px-2 rounded-xl border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            {BILLING_REPORTS_DATE_RANGES.map((d) => (
              <option key={d.value} value={d.value} className="bg-popover text-text-primary">
                {t(d.labelKey)}
              </option>
            ))}
          </select>
        </label>

        {/* 2. Library */}
        <div className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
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
        <div className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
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
        <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
          <span>{t('FILTER_PLAN')}</span>
          <select
            id="billing-reports-plan"
            name="plan"
            value={filters.plan}
            onChange={(e) => onFilterChange('plan', e.target.value)}
            className="py-1.5 px-2 rounded-xl border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">{t('FILTER_ALL_PLANS')}</option>
            {plans.map((p) => (
              <option key={p} value={p} className="bg-popover text-text-primary">{p}</option>
            ))}
          </select>
        </label>

        {/* 5. Status */}
        <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
          <span>{t('FILTER_STATUS')}</span>
          <select
            id="billing-reports-status"
            name="status"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="py-1.5 px-2 rounded-xl border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">{t('FILTER_ALL_STATUSES')}</option>
            <option value="ACTIVE" className="bg-popover text-text-primary">{t('FILTER_STATUS_ACTIVE')}</option>
            <option value="TRIAL" className="bg-popover text-text-primary">{t('FILTER_STATUS_TRIAL')}</option>
            <option value="MAINTENANCE" className="bg-popover text-text-primary">{t('FILTER_STATUS_MAINTENANCE')}</option>
            <option value="SUSPENDED" className="bg-popover text-text-primary">{t('FILTER_STATUS_SUSPENDED')}</option>
            <option value="DRAFT" className="bg-popover text-text-primary">{t('FILTER_STATUS_DRAFT')}</option>
          </select>
        </label>

        {/* 6. Admin */}
        <div className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
          <span>{t('FILTER_ADMIN')}</span>
          <SearchableCombobox
            options={[
              { value: 'ALL', label: t('FILTER_ALL_ADMINS') },
              ...admins.map((adm): ComboboxOption => ({ value: adm.id, label: adm.name })),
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
        <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
          <span>{t('FILTER_PAYMENT')}</span>
          <select
            id="billing-reports-payment-status"
            name="paymentStatus"
            value={filters.paymentStatus}
            onChange={(e) => onFilterChange('paymentStatus', e.target.value)}
            className="py-1.5 px-2 rounded-xl border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus cursor-pointer"
          >
            <option value="ALL" className="bg-popover text-text-primary">{t('FILTER_ALL_PAYMENTS')}</option>
            {paymentStatuses.map((st) => (
              <option key={st} value={st} className="bg-popover text-text-primary">
                {['PAID', 'PENDING', 'FAILED', 'REFUNDED', 'OVERDUE'].includes(st.toUpperCase())
                  ? t(`PAYMENT_STATUS_${st.toUpperCase()}`)
                  : st}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
