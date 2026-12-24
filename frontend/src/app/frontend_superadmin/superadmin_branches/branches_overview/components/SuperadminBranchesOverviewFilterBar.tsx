'use client';
// RESPONSIBILITY: Provide search, multi-tenant library filter, and status filter for branches.
import { useTranslations } from 'next-intl';
import { Search, X, RotateCcw } from 'lucide-react';
import type { SuperadminLibraryOption, BranchOperatingStatus } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface SuperadminBranchesOverviewFilterBarProps {
  search: string;
  setSearch: (v: string) => void;
  selectedLibraryId: string;
  setSelectedLibraryId: (v: string) => void;
  statusFilter: 'all' | BranchOperatingStatus;
  setStatusFilter: (v: 'all' | BranchOperatingStatus) => void;
  availableLibraries: SuperadminLibraryOption[];
  onReset: () => void;
  onExportCsv?: () => void;
  onExportExcel?: () => void;
  onPrint?: () => void;
  filteredCount: number;
  totalCount: number;
}

export default function SuperadminBranchesOverviewFilterBar({
  search,
  setSearch,
  selectedLibraryId,
  setSelectedLibraryId,
  statusFilter,
  setStatusFilter,
  availableLibraries,
  onReset,
  filteredCount,
  totalCount,
}: SuperadminBranchesOverviewFilterBarProps) {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  const hasFilters = search !== '' || selectedLibraryId !== 'all' || statusFilter !== 'all';

  return (
    <div className="flex flex-wrap items-center gap-2.5 p-3.5 rounded-2xl bg-card border border-border w-full shadow-card">
      <div className="relative flex-1 min-w-[220px]">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
        <input
          id="branches-overview-search"
          name="branchesOverviewSearch"
          aria-label={t('SEARCH_PLACEHOLDER')}
          maxLength={100}
          type="search"
          placeholder={t('SEARCH_PLACEHOLDER')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-h-11 w-full pl-9 pr-11 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:ring-1 focus:ring-focus-ring outline-none"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label={t('CLEAR_SEARCH')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
          >
            <X size={12} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="min-w-[210px]">
        <SearchableCombobox
          aria-label={t('FILTER_LIBRARY_ARIA')}
          options={[
            { value: 'all', label: t('ALL_LIBRARIES') },
            ...availableLibraries.map((lib): ComboboxOption => ({
              value: lib.id,
              label: lib.name,
              subLabel: t('BRANCHES_COUNT_SUFFIX', { count: lib.currentBranchCount }),
            })),
          ]}
          value={selectedLibraryId}
          onChange={setSelectedLibraryId}
          placeholder={t('ALL_LIBRARIES')}
          searchPlaceholder={t('SEARCH_LIBRARY')}
          clearable={false}
          countLabel={t('LIBRARIES_LABEL')}
        />
      </div>

      <select
        id="branches-overview-status"
        name="branchesOverviewStatus"
        aria-label={t('FILTER_STATUS_ARIA')}
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value as 'all' | BranchOperatingStatus)}
        className="min-h-11 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-text-primary hover:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
      >
        <option value="all">{t('ALL_STATUSES')}</option>
        <option value="active">{t('ACTIVE_ONLY')}</option>
        <option value="suspended">{t('SUSPENDED_ONLY')}</option>
        <option value="deactivated">{t('DEACTIVATED_ONLY')}</option>
        <option value="closed">{t('CLOSED_ONLY')}</option>
      </select>

      {hasFilters && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-danger-bg text-danger-text border border-border hover:bg-danger-bg motion-safe:transition-all cursor-pointer"
          title={t('CLEAR_FILTERS')}
        >
          <RotateCcw size={12} aria-hidden="true" />
          <span>{t('RESET')}</span>
        </button>
      )}

      <div className="text-xs text-text-secondary ml-auto font-medium">
        {t('SHOWING_COUNT', { filtered: filteredCount, total: totalCount })}
      </div>
    </div>
  );
}
