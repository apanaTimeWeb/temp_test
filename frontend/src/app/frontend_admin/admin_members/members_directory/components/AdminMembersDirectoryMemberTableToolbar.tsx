'use client';

import { Clock, DownloadCloud, FileSpreadsheet, Filter, IndianRupee, Printer, RotateCcw, Search, X } from 'lucide-react';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface AdminMembersDirectoryMemberTableToolbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  planFilter: string;
  onPlanFilterChange: (plan: string) => void;
  availablePlans: readonly string[];
  shiftFilter: string;
  onShiftFilterChange: (shift: string) => void;
  availableShifts: readonly string[];
  feeFilter: 'all' | 'Paid' | 'Due';
  onFeeFilterChange: (fee: 'all' | 'Paid' | 'Due') => void;
  isFilterActive: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
  matchedCount: number;
  totalCount: number;
}

export function AdminMembersDirectoryMemberTableToolbar({
  searchQuery,
  onSearchChange,
  planFilter,
  onPlanFilterChange,
  availablePlans,
  shiftFilter,
  onShiftFilterChange,
  availableShifts,
  feeFilter,
  onFeeFilterChange,
  isFilterActive,
  onResetFilters,
  onExportCsv,
  onExportExcel,
  onPrint,
  matchedCount,
  totalCount,
}: AdminMembersDirectoryMemberTableToolbarProps) {
  return (
    <div className="flex flex-col gap-3 p-3.5 sm:p-4 border-b border-border bg-surface-highlight">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" aria-hidden="true" />
          <input id="adm-members-directory-member-table-toolbar-search-query" name="adm-members-directory-member-table-toolbar-search-query"
            maxLength={100}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search member by name, ID, phone, email, seat, plan..."
            className="min-h-11 w-full rounded-xl border border-border bg-input ps-10 pe-10 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring motion-safe:transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="inline-flex min-h-11 min-w-11 items-center justify-center absolute end-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            >
              <X size={14} className="text-danger-text" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onExportCsv} title="Download filtered members as CSV" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-info bg-info-bg px-3 py-2 text-xs font-semibold text-info-text hover:opacity-90 motion-safe:transition-opacity shadow-card cursor-pointer">
            <DownloadCloud size={14} className="shrink-0" aria-hidden="true" /> <span>CSV</span>
          </button>
          <button type="button" onClick={onExportExcel} title="Download filtered members as Excel (.xls)" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-opacity shadow-card cursor-pointer">
            <FileSpreadsheet size={14} className="shrink-0" aria-hidden="true" /> <span>Excel</span>
          </button>
          <button type="button" onClick={onPrint} title="Print member directory roster" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3 py-2 text-xs font-semibold text-primary-text hover:opacity-90 motion-safe:transition-opacity shadow-card cursor-pointer">
            <Printer size={14} className="shrink-0" aria-hidden="true" /> <span>Print</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-border">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-40">
            <SearchableCombobox
              aria-label="Filter by plan"
              options={[
                { value: 'all', label: 'All Plans' },
                ...availablePlans.map((plan): ComboboxOption => ({ value: plan, label: plan })),
              ]}
              value={planFilter}
              onChange={onPlanFilterChange}
              placeholder="All Plans"
              searchPlaceholder="Search plan..."
              clearable={false}
              countLabel="plans"
            />
          </div>

          {availableShifts.length > 0 && (
            <div className="min-w-40">
              <SearchableCombobox
                aria-label="Filter by shift"
                options={[
                  { value: 'all', label: 'All Shifts' },
                  ...availableShifts.map((shift): ComboboxOption => ({ value: shift, label: shift })),
                ]}
                value={shiftFilter}
                onChange={onShiftFilterChange}
                placeholder="All Shifts"
                searchPlaceholder="Search shift..."
                clearable={false}
                countLabel="shifts"
              />
            </div>
          )}

          <div className="relative flex items-center">
            <IndianRupee size={13} className="absolute start-2.5 text-success-text pointer-events-none" aria-hidden="true" />
            <select id="adm-members-directory-member-table-toolbar-fee-filter" name="adm-members-directory-member-table-toolbar-fee-filter" value={feeFilter} onChange={(e) => onFeeFilterChange(e.target.value as 'all' | 'Paid' | 'Due')} aria-label="Filter by fee status" className="min-h-11 rounded-xl border border-border bg-input ps-7 pe-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
              <option value="all">All Fees</option>
              <option value="Paid">Paid</option>
              <option value="Due">Due Fee</option>
            </select>
          </div>

          {isFilterActive && (
            <button type="button" onClick={onResetFilters} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity">
              <RotateCcw size={12} aria-hidden="true" /> Reset
            </button>
          )}
        </div>

        <span className="text-xs font-medium text-text-secondary shrink-0">{matchedCount} of {totalCount} records</span>
      </div>
    </div>
  );
}
