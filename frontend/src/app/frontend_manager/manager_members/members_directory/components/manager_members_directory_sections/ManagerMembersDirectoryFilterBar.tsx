'use client';

import {
  MANAGER_MEMBERS_GENDER_OPTIONS,
} from '@/app/frontend_manager/manager_members/members_directory/constants/ManagerMembersDirectoryConstants';
import { MultiSelectDropdown } from '@/components/ui/select/MultiSelectDropdown';
import { Download, MessageSquare, RotateCcw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerMembersDirectoryFilterBarProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  planFilter: string;
  setPlanFilter: (val: string) => void;
  shiftFilters: string[];
  setShiftFilters: (vals: string[]) => void;
  genderFilter: string;
  setGenderFilter: (val: string) => void;
  expiryFilter: string;
  setExpiryFilter: (val: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv?: () => void;
  filteredCount?: number;
  onOpenBulkWhatsApp?: () => void;
  bulkWhatsAppLoadedCount?: number;
  planOptions?: string[];
  shiftOptions?: string[];
}

export function ManagerMembersDirectoryFilterBar({
  searchQuery,
  setSearchQuery,
  planFilter,
  setPlanFilter,
  shiftFilters,
  setShiftFilters,
  genderFilter,
  setGenderFilter,
  expiryFilter,
  setExpiryFilter,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
  filteredCount,
  onOpenBulkWhatsApp,
  bulkWhatsAppLoadedCount,
  planOptions,
  shiftOptions,
}: ManagerMembersDirectoryFilterBarProps) {
  const tManagerUi = useTranslations('manager.manager_member_directory.ui');
  const resolvedShiftOptions = shiftOptions && shiftOptions.length > 0 ? shiftOptions : [];

  return (
    <div className="flex flex-wrap items-center gap-2.5 mb-5 p-3 rounded-xl bg-surface border border-border w-full max-w-full min-w-0">
      {/* Search Bar */}
      <div className="relative flex-1 min-w-[200px] w-full sm:w-auto">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none z-10" />
        <label htmlFor="manager-members-search" className="sr-only">
          {tManagerUi('search_by_name_or_id')}
        </label>
        <input maxLength={100}
          id="manager-members-search"
          name="search"
          type="search"
          className="mgr-input !pl-10 !pr-11 text-xs w-full"
          placeholder="Search name, ID, phone, seat…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer"
            title="Clear search"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Plan Filter (live API options only — no hardcoded fallback) */}
      <select
        id="manager-members-filter-plan"
        name="planFilter"
        aria-label="Filter by membership plan"
        value={planFilter}
        onChange={(e) => setPlanFilter(e.target.value)}
        className="min-h-11 rounded-lg border border-border bg-card px-2.5 py-2 text-xs font-medium text-primary-text hover:border-primary focus:ring-1 focus:ring-focus-ring shadow-sm cursor-pointer w-full sm:w-auto"
      >
        <option value="all">All Plans</option>
        {(planOptions ?? []).map((planName) => (
          <option key={planName} value={planName}>
            {planName}
          </option>
        ))}
      </select>

      {/* Shift Filter (multi-select individual shifts) */}
      <div className="w-full sm:w-auto sm:min-w-[170px]">
        <MultiSelectDropdown
          id="manager-members-filter-shift"
          name="shiftFilter"
          aria-label="Filter by shift"
          data-testid="manager-members-shift-multiselect"
          options={resolvedShiftOptions.map((shiftName) => ({ value: shiftName, label: shiftName }))}
          values={shiftFilters}
          onChange={setShiftFilters}
          placeholder={tManagerUi('all_shifts_placeholder')}
          selectedCountLabel={(count) => tManagerUi('shifts_selected_count', { count })}
          selectAllLabel={tManagerUi('select_all_label')}
          clearLabel={tManagerUi('clear_label')}
          emptyMessage={tManagerUi('no_shifts_configured')}
        />
      </div>

      {/* Gender Filter */}
      <select
        id="manager-members-filter-gender"
        name="genderFilter"
        aria-label="Filter by gender"
        value={genderFilter}
        onChange={(e) => setGenderFilter(e.target.value)}
        className="rounded-lg border border-border bg-card px-2.5 py-2 text-xs font-medium text-primary-text hover:border-primary focus:ring-1 focus:ring-focus-ring shadow-sm cursor-pointer w-full sm:w-auto"
      >
        <option value="all">All Genders</option>
        {MANAGER_MEMBERS_GENDER_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {tManagerUi(opt.labelKey) || opt.value}
          </option>
        ))}
      </select>

      {/* Expiry Filter */}
      <select
        id="manager-members-filter-expiry"
        name="expiryFilter"
        aria-label="Filter by validity expiration"
        value={expiryFilter}
        onChange={(e) => setExpiryFilter(e.target.value)}
        className="rounded-lg border border-border bg-card px-2.5 py-2 text-xs font-medium text-primary-text hover:border-primary focus:ring-1 focus:ring-focus-ring shadow-sm cursor-pointer w-full sm:w-auto"
      >
        <option value="all">All Expiry Dates</option>
        <option value="7days">Expiring within 7 Days</option>
        <option value="30days">Expiring within 30 Days</option>
      </select>

      {/* Action buttons (Reset & Export CSV) */}
      <div className="flex items-center gap-2 sm:ml-auto">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-danger-bg text-danger-text border border-danger hover:opacity-90 motion-safe:transition-all cursor-pointer shadow-sm"
            title="Clear all active filters"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        )}

        {onOpenBulkWhatsApp && (
          <button
            type="button"
            onClick={onOpenBulkWhatsApp}
            disabled={(bulkWhatsAppLoadedCount ?? filteredCount ?? 0) === 0}
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold py-2 px-3.5 rounded-xl border border-success bg-success-bg text-success-text hover:text-on-primary hover:bg-success hover:border-success motion-safe:transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title={
              bulkWhatsAppLoadedCount !== undefined && filteredCount !== undefined && filteredCount > bulkWhatsAppLoadedCount
                ? `Send Bulk WhatsApp (${bulkWhatsAppLoadedCount} loaded of ${filteredCount} matching)`
                : 'Send Bulk WhatsApp to Filtered Members'
            }
          >
            <MessageSquare size={14} />
            <span>
              {bulkWhatsAppLoadedCount !== undefined && filteredCount !== undefined && filteredCount > bulkWhatsAppLoadedCount
                ? `Bulk WhatsApp (${bulkWhatsAppLoadedCount}/${filteredCount})`
                : `Bulk WhatsApp (${bulkWhatsAppLoadedCount ?? filteredCount ?? 0})`}
            </span>
          </button>
        )}

        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 text-xs font-semibold py-2 px-3.5 rounded-xl border border-primary bg-primary-subtle text-primary-text hover:text-on-primary hover:bg-primary hover:border-primary motion-safe:transition-all shadow-sm active:scale-95 cursor-pointer"
            title="Export Filtered Students List as CSV"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        )}
      </div>
    </div>
  );
}
export default ManagerMembersDirectoryFilterBar;

