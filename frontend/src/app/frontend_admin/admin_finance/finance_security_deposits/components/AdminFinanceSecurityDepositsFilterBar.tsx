'use client';
// RESPONSIBILITY: Renders records header and search/status filter bar for Security Deposits.

import type { SecurityDepositStatus } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { RotateCcw, Search, ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminFinanceSecurityDepositsFilterBarProps {
  filteredCount: number;
  searchQuery: string;
  statusFilter: 'all' | SecurityDepositStatus;
  hasActiveFilters: boolean;
  onSearchChange: (q: string) => void;
  onStatusChange: (status: 'all' | SecurityDepositStatus) => void;
  onResetFilters: () => void;
  children: React.ReactNode;
}

export function AdminFinanceSecurityDepositsFilterBar({
  filteredCount,
  searchQuery,
  statusFilter,
  hasActiveFilters,
  onSearchChange,
  onStatusChange,
  onResetFilters,
  children,
}: AdminFinanceSecurityDepositsFilterBarProps) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <ShieldCheck size={18} className="text-primary-text" aria-hidden="true" />
            <h2 className="text-xl font-bold text-text-primary tracking-tight">{t('RECORDS_TITLE')}</h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-border-focus">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              {t('DEPOSITS_FOUND', { count: filteredCount })}
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1">{t('RECORDS_SUBTITLE')}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-56">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input id="adm-finance-security-deposits-filter-bar-search-query" name="adm-finance-security-deposits-filter-bar-search-query"
            maxLength={100}
            type="text"
            aria-label={t('SEARCH_PLACEHOLDER')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('SEARCH_PLACEHOLDER')}
            className="w-full min-h-11 ps-9 pe-10 py-2 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring"
          />
          {searchQuery ? (
            <button
              type="button"
              aria-label="Clear search"
              title="Clear search"
              onClick={() => onSearchChange('')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center absolute end-0 top-1/2 -translate-y-1/2 rounded-e-xl text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <X size={13} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <select id="adm-finance-security-deposits-filter-bar-status-filter" name="adm-finance-security-deposits-filter-bar-status-filter"
          aria-label={t('COL_STATUS')}
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value as 'all' | SecurityDepositStatus)}
          className="min-h-11 px-3 py-2 rounded-xl text-xs border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer"
        >
          <option value="all">{t('ALL_STATUS')}</option>
          <option value="held">{t('STATUS_HELD')}</option>
          <option value="refunded">{t('STATUS_REFUNDED')}</option>
          <option value="forfeited">{t('STATUS_FORFEITED')}</option>
        </select>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-danger-text bg-danger-bg hover:opacity-90 border border-danger cursor-pointer motion-safe:transition-opacity"
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>{t('RESET_FILTERS')}</span>
          </button>
        ) : null}
      </div>

      {children}
    </div>
  );
}
