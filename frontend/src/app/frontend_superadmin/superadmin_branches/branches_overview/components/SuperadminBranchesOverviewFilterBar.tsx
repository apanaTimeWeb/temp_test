'use client';
// RESPONSIBILITY: Provide search, multi-tenant library filter, and status filter for branches.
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
  const hasFilters = search !== '' || selectedLibraryId !== 'all' || statusFilter !== 'all';

  return (
    <div className="flex flex-wrap items-center gap-2.5 p-3.5 rounded-2xl bg-card border border-border w-full shadow-card">
      {/* Search Input */}
      <div className="relative flex-1 min-w-[220px]">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        <input
          maxLength={100}
          type="search"
          placeholder="Search by branch name, code, manager, city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:ring-1 focus:ring-focus-ring outline-none"
        />
        {search && (
          <button type="button" onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary">
            <X size={12} />
          </button>
        )}
      </div>

      {/* Library Account Multi-Tenant Filter */}
      <div className="min-w-[210px]">
        <SearchableCombobox
          aria-label="Filter by Library Account"
          options={[
            { value: 'all', label: 'All Library Accounts' },
            ...availableLibraries.map((lib): ComboboxOption => ({
              value: lib.id,
              label: lib.name,
              subLabel: `${lib.currentBranchCount} branches`,
            })),
          ]}
          value={selectedLibraryId}
          onChange={setSelectedLibraryId}
          placeholder="All Library Accounts"
          searchPlaceholder="Search library..."
          clearable={false}
          countLabel="libraries"
        />
      </div>

      {/* Operating Status Filter */}
      <select
        aria-label="Filter by Operating Status"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value as 'all' | BranchOperatingStatus)}
        className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-text-primary hover:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
      >
        <option value="all">All Statuses</option>
        <option value="active">Active Only</option>
        <option value="suspended">Suspended Only</option>
        <option value="deactivated">Deactivated Only</option>
        <option value="closed">Closed / Archived Only</option>
      </select>

      {/* Reset */}
      {hasFilters && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-danger-bg text-danger-text border border-border hover:bg-danger-bg motion-safe:transition-all cursor-pointer"
          title="Clear all filters"
        >
          <RotateCcw size={12} />
          <span>Reset</span>
        </button>
      )}

      {/* Filter summary */}
      <div className="text-xs text-muted ml-auto font-medium">
        Showing {filteredCount} of {totalCount} branches
      </div>
    </div>
  );
}
