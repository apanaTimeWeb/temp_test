'use client';
/** Responsibility: Superadmin Libraries Overview Filter Bar; handles search text, plan dropdown, status tabs, reset action, and export triggers. */
import { Search, X, RotateCcw, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';

interface SuperadminLibrariesOverviewFilterBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  planFilter: string;
  setPlanFilter: (plan: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrintRoster: () => void;
  filteredCount: number;
  totalCount: number;
  planOptions?: string[];
}

export default function SuperadminLibrariesOverviewFilterBar({
  searchQuery,
  setSearchQuery,
  planFilter,
  setPlanFilter,
  statusFilter,
  setStatusFilter,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
  onExportExcel,
  onPrintRoster,
  filteredCount,
  totalCount,
  planOptions,
}: SuperadminLibrariesOverviewFilterBarProps) {
  const comboboxPlanOptions = [
    { value: 'all', label: 'All Membership Plans' },
    ...(planOptions ?? []).map((p) => ({ value: p, label: p })),
  ];
  return (
    <div className="flex flex-wrap items-center gap-2.5 mb-5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border w-full max-w-full min-w-0 shadow-card">
      {/* Search Input */}
      <div className="relative flex-1 min-w-[200px] w-full sm:w-auto">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none z-10" />
        <input id="sa-libraries-filter-search" name="librariesFilterSearch" aria-label="Search by library name, owner, city, code" maxLength={120}
          type="search"
          placeholder="Search by library name, owner, city, code..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-8 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:ring-1 focus:ring-focus-ring outline-none motion-safe:transition-all"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer p-0.5"
            title="Clear search"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Plan Filter */}
      <div className="w-full sm:w-48">
        <SearchableCombobox
          aria-label="Filter by plan"
          options={comboboxPlanOptions}
          value={planFilter}
          onChange={setPlanFilter}
          placeholder="All Membership Plans"
          searchPlaceholder="Search plan..."
          clearable={false}
          countLabel="plans"
        />
      </div>

      {/* Status Filter */}
      <div className="w-full sm:w-48">
        <SearchableCombobox
          aria-label="Filter by operating status"
          options={[
            { value: 'all', label: 'All Operating Statuses' },
            { value: 'Active', label: 'Active Facilities' },
            { value: 'Trial', label: 'Trial Facilities' },
            { value: 'Maintenance', label: 'Under Maintenance' },
            { value: 'Suspended', label: 'Suspended Facilities' },
            { value: 'Draft', label: 'Draft Facilities' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
          placeholder="All Operating Statuses"
          searchPlaceholder="Search status..."
          clearable={false}
          countLabel="statuses"
        />
      </div>

      {/* Reset Button */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-danger-bg text-danger-text border border-border hover:opacity-90 motion-safe:transition-all cursor-pointer shadow-xs"
          title="Clear all active filters"
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>
      )}

      {/* Export Action Tools & Count Pill */}
      <div className="ml-auto flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-success-bg text-success-text hover:opacity-90 text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs"
          title="Export filtered libraries to CSV"
        >
          <Download size={13} className="text-success-text" />
          <span>CSV</span>
        </button>

        <button
          type="button"
          onClick={onExportExcel}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs"
          title="Export filtered libraries to Excel (.xls)"
        >
          <FileSpreadsheet size={13} className="text-primary-text" />
          <span>Excel</span>
        </button>

        <button
          type="button"
          onClick={onPrintRoster}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-info-bg text-info-text hover:opacity-90 text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs"
          title="Print facilities roster"
        >
          <Printer size={13} className="text-info-text" />
          <span>Print</span>
        </button>

        <span className="text-xs text-text-secondary font-semibold px-2.5 py-1.5 rounded-lg bg-surface border border-border">
          {filteredCount} of {totalCount} Libraries
        </span>
      </div>
    </div>
  );
}
