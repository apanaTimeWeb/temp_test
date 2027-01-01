// RESPONSIBILITY: Filter bar for branch, status, priority, maintenance type, and debounced search.
// FLOW: AdminAssetsMaintenancePage -> AdminAssetsMaintenanceFilters

'use client';

import {
  ADMIN_MAINTENANCE_PRIORITIES,
  ADMIN_MAINTENANCE_STATUSES,
  ADMIN_MAINTENANCE_TYPES,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/constants/admin_assets_maintenance.constants';
import { RotateCcw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface BranchOption {
  readonly id: string;
  readonly name: string;
}

interface AdminAssetsMaintenanceFiltersProps {
  branchFilter: string;
  onBranchChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  priorityFilter: string;
  onPriorityChange: (value: string) => void;
  typeFilter: string;
  onTypeChange: (value: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  branches: BranchOption[];
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

const SELECT_CLS =
  'min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-xs sm:text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

export function AdminAssetsMaintenanceFilters({
  branchFilter,
  onBranchChange,
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
  typeFilter,
  onTypeChange,
  searchQuery,
  onSearchChange,
  branches,
  hasActiveFilters,
  onClearFilters,
}: AdminAssetsMaintenanceFiltersProps) {
  const t = useTranslations('ADMIN_ASSETS_MAINTENANCE');

  return (
    <div
      data-testid="admin_assets_maintenance-filters-bar"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-card"
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary"
          />
          <input
            id="admin-maint-search-input"
            name="search"
            type="text"
            maxLength={120}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={t('FILTERS.SEARCH_LABEL')}
            placeholder={t('FILTERS.SEARCH_PLACEHOLDER')}
            data-testid="admin_assets_maintenance-filter-search"
            className="min-h-11 w-full rounded-md border border-border bg-input ps-9 pe-3 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        <select
          id="admin-maint-branch-filter"
          name="branchId"
          value={branchFilter}
          onChange={(e) => onBranchChange(e.target.value)}
          aria-label={t('FILTERS.BRANCH_LABEL')}
          data-testid="admin_assets_maintenance-filter-branch"
          className={SELECT_CLS}
        >
          <option value="ALL">{t('FILTERS.ALL_BRANCHES')}</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>

        <select
          id="admin-maint-status-filter"
          name="status"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          aria-label={t('FILTERS.STATUS_LABEL')}
          data-testid="admin_assets_maintenance-filter-status"
          className={SELECT_CLS}
        >
          <option value="ALL">{t('FILTERS.ALL_STATUSES')}</option>
          {ADMIN_MAINTENANCE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(`STATUS.${status}`)}
            </option>
          ))}
        </select>

        <select
          id="admin-maint-priority-filter"
          name="priority"
          value={priorityFilter}
          onChange={(e) => onPriorityChange(e.target.value)}
          aria-label={t('FILTERS.PRIORITY_LABEL')}
          data-testid="admin_assets_maintenance-filter-priority"
          className={SELECT_CLS}
        >
          <option value="ALL">{t('FILTERS.ALL_PRIORITIES')}</option>
          {ADMIN_MAINTENANCE_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {t(`PRIORITY.${priority}`)}
            </option>
          ))}
        </select>

        <select
          id="admin-maint-type-filter"
          name="maintenanceType"
          value={typeFilter}
          onChange={(e) => onTypeChange(e.target.value)}
          aria-label={t('FILTERS.TYPE_LABEL')}
          data-testid="admin_assets_maintenance-filter-type"
          className={SELECT_CLS}
        >
          <option value="ALL">{t('FILTERS.ALL_TYPES')}</option>
          {ADMIN_MAINTENANCE_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`TYPE.${type}`)}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClearFilters}
            data-testid="admin_assets_maintenance-filter-clear"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{t('FILTERS.CLEAR')}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default AdminAssetsMaintenanceFilters;
