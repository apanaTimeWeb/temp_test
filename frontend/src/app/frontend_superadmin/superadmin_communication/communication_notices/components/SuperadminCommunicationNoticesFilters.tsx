'use client';
// RESPONSIBILITY: Render modern Cyber-Luxury search and status filters for Platform Notices.
// FLOW: SuperadminCommunicationNoticesPageClient -> SuperadminCommunicationNoticesFilters.

import React from 'react';
import { useTranslations } from 'next-intl';
import { RotateCcw, Search } from 'lucide-react';

interface NoticesFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: 'All' | 'Active' | 'Expired';
  onStatusChange: (status: 'All' | 'Active' | 'Expired') => void;
  hasActiveFilters: boolean;
  onReset: () => void;
}

export function SuperadminCommunicationNoticesFilters({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  hasActiveFilters,
  onReset,
}: NoticesFiltersProps) {
  const tCopy = useTranslations('SUPERADMIN_COMMUNICATION');
  return (
    <div className="rounded-2xl bg-card border border-border p-4 shadow-card">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-3" aria-hidden="true" />
          <input
            id="communication-notices-search"
            name="communicationNoticesSearch"
            maxLength={100}
            type="text"
            aria-label={tCopy('COPY.NOTICES_SEARCH_ARIA')}
            placeholder={tCopy('COPY.NOTICES_SEARCH_PLACEHOLDER')}
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-11 w-full pl-10 pr-4 py-2 rounded-xl bg-input border border-border text-text-primary text-xs placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-focus-ring focus:border-border-focus motion-safe:transition-all"
          />
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-2.5 justify-between sm:justify-end flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-secondary font-medium">{tCopy('COPY.NOTICES_STATUS_LABEL')}</span>
            <select
              id="communication-notices-status"
              name="communicationNoticesStatus"
              aria-label={tCopy('COPY.NOTICES_FILTER_STATUS_ARIA')}
              value={statusFilter}
              onChange={(e) => onStatusChange(e.target.value as 'All' | 'Active' | 'Expired')}
              className="min-h-11 py-2 px-3 rounded-xl bg-input border border-border text-text-primary text-xs focus:ring-2 focus:ring-focus-ring focus:outline-none motion-safe:transition-all cursor-pointer"
            >
              <option value="All">{tCopy('COPY.NOTICES_STATUS_ALL')}</option>
              <option value="Active">{tCopy('COPY.NOTICES_STATUS_ACTIVE_ONLY')}</option>
              <option value="Expired">{tCopy('COPY.NOTICES_STATUS_EXPIRED_ONLY')}</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-info-text bg-info-bg border border-border hover:opacity-90 motion-safe:transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tCopy('COPY.NOTICES_RESET_FILTERS')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
