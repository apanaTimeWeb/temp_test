// components/SuperadminUsageQuotaRequestsFilters.tsx
// RESPONSIBILITY: Render search and filter controls for quota upgrade requests.
import React from 'react';
import { RefreshCw, Search, RotateCcw } from 'lucide-react';
import { useSuperadminUsageQuotaRequestsStore } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/state/useSuperadminUsageQuotaRequestsStore';
import {
  QUOTA_FILTER_STATUS_OPTIONS,
  QUOTA_FILTER_RESOURCE_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/constants/SuperadminUsageQuotaRequestsConstants';
import type {
  QuotaRequestStatus,
  QuotaRequestResourceType,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';

interface SuperadminUsageQuotaRequestsFiltersProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function SuperadminUsageQuotaRequestsFilters({
  onRefresh,
  isRefreshing,
}: SuperadminUsageQuotaRequestsFiltersProps = {}) {
  const {
    search,
    status,
    resourceType,
    setSearch,
    setStatus,
    setResourceType,
    resetFilters,
  } = useSuperadminUsageQuotaRequestsStore();

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      {/* Search Input */}
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
        <input maxLength={100}
          type="text"
          aria-label="Search quota requests"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by library name, reason, or submitter..."
          className="w-full rounded-xl border border-border bg-input pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-focus-ring focus:border-border-focus motion-safe:transition-colors"
        />
      </div>

      {/* Dropdown Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter by request status"
          value={status}
          onChange={(e) => setStatus(e.target.value as 'ALL' | QuotaRequestStatus)}
          className="rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-colors cursor-pointer"
        >
          {QUOTA_FILTER_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by resource type"
          value={resourceType}
          onChange={(e) => setResourceType(e.target.value as 'ALL' | QuotaRequestResourceType)}
          className="rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-colors cursor-pointer"
        >
          {QUOTA_FILTER_RESOURCE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh Quota Requests"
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
          aria-label="Reset filters"
          className="rounded-xl border border-border bg-surface p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer motion-safe:active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}