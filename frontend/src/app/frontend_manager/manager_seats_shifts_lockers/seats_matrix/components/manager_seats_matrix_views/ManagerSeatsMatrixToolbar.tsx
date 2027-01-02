'use client';

import type { SeatMatrixBranchShift } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { Armchair, ArrowLeftRight, Download, LayoutGrid, List, Plus, RotateCcw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerSeatsMatrixToolbarProps {
  viewMode: 'grid' | 'table';
  setViewMode: (mode: 'grid' | 'table') => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  shiftOptions?: SeatMatrixBranchShift[];
  zoneOptions?: string[];
  statusFilter: string;
  onStatusChange: (status: string) => void;
  genderFilter: 'all' | 'Male' | 'Female';
  onGenderChange: (gender: 'all' | 'Male' | 'Female') => void;
  zoneFilter: string;
  onZoneChange: (zone: string) => void;
  isFiltered: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onOpenSwapModal: () => void;
  onOpenAddModal: () => void;
}

/** 2-tier view switch, action buttons, and search/shift/status/gender/zone filters for Seat Matrix. */
export function ManagerSeatsMatrixToolbar({
  viewMode,
  setViewMode,
  searchQuery,
  onSearchChange,
  activeTab,
  onTabChange,
  shiftOptions = [],
  zoneOptions = [],
  statusFilter,
  onStatusChange,
  genderFilter,
  onGenderChange,
  zoneFilter,
  onZoneChange,
  isFiltered,
  onResetFilters,
  onExportCsv,
  onOpenSwapModal,
  onOpenAddModal,
}: ManagerSeatsMatrixToolbarProps) {
  const tManagerUi = useTranslations('manager.manager_seat_matrix.ui');

  return (
    <div className="flex flex-col gap-4 p-4 rounded-2xl bg-card border border-border shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-subtle text-text-primary flex items-center justify-center">
            <Armchair size={20} />
          </div>
          <div>
            <h1 className="text-base font-bold text-text-primary">Reading Hall Seat Matrix</h1>
            <p className="text-xs text-text-secondary">Interactive Multi-Shift Vacancy & Student Allocation Grid</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-surface border border-border">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`flex items-center gap-1.5 min-h-11 px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <LayoutGrid size={13} /> Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`flex items-center gap-1.5 min-h-11 px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <List size={13} /> Table
            </button>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 min-h-11 text-xs font-semibold py-1.5 px-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
          >
            <Download size={13} /> Export CSV
          </button>

          <button
            type="button"
            onClick={onOpenSwapModal}
            data-testid="manager-seat-matrix-swap-btn"
            className="inline-flex items-center gap-1.5 min-h-11 text-xs font-bold py-1.5 px-3 rounded-xl border border-primary bg-primary-subtle hover:opacity-90 text-text-primary motion-safe:transition-colors cursor-pointer"
            title="Directly swap or relocate seats without vacating or losing data"
          >
            <ArrowLeftRight size={13} /> Swap Seats
          </button>

          <button
            type="button"
            onClick={onOpenAddModal}
            className="mgr-btn-primary mgr-btn-sm min-h-11 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <Plus size={14} /> Add Seat
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="mgr-input-icon-wrap relative flex-1 min-w-0 sm:min-w-[240px]">
          <Search size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-text-primary pointer-events-none" />
          <input
            id="seat-matrix-search"
            name="search"
            maxLength={100}
            type="search"
            aria-label={tManagerUi('search_by_seat_branch_or_student')}
            placeholder={tManagerUi('search_by_seat_branch_or_student')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="mgr-input mgr-input-with-icon !pl-10 pr-9 text-xs w-full min-h-11 rounded-xl border border-border bg-surface text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              title="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center p-1 text-danger-text hover:opacity-80 rounded-full motion-safe:transition-colors cursor-pointer"
            >
              <X size={14} className="shrink-0 text-danger-text" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center p-1 rounded-xl bg-surface border border-border overflow-x-auto max-w-full min-h-11 shrink-0">
            <button
              type="button"
              onClick={() => onTabChange('All')}
              className={`min-h-11 px-2.5 py-1 text-xs font-semibold rounded-lg motion-safe:transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'All' ? 'bg-card text-text-primary font-bold shadow-sm' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {tManagerUi('shift_tab_all')}
            </button>
            {shiftOptions.map((sh) => (
              <button
                type="button"
                key={sh.id}
                onClick={() => onTabChange(sh.name)}
                className={`min-h-11 px-2.5 py-1 text-xs font-semibold rounded-lg motion-safe:transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab.toLowerCase() === sh.name.toLowerCase() ? 'bg-card text-text-primary font-bold shadow-sm' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {sh.name}
              </button>
            ))}
          </div>

          <select id="seatsmatrixtoolbar_statusfilter_1"
            name="statusFilter"
            aria-label="Filter seats by status"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className="bg-surface text-text-primary text-xs font-semibold px-3 min-h-11 rounded-xl border border-border hover:border-primary focus:ring-1 focus:ring-primary motion-safe:transition-colors cursor-pointer shrink-0"
          >
            <option value="all">⚡ All Statuses</option>
            <option value="free">🟢 Available (Free)</option>
            <option value="occupied">🔴 Occupied</option>
            <option value="reserved">🔒 Reserved</option>
            <option value="expiring">🟡 Expiring Soon</option>
            <option value="maintenance">⚪ Maintenance</option>
            <option value="broken">🛠 Broken</option>
          </select>

          <select id="seatsmatrixtoolbar_genderfilter_2"
            name="genderFilter"
            aria-label="Filter seats by gender"
            value={genderFilter}
            onChange={(e) => onGenderChange(e.target.value as 'all' | 'Male' | 'Female')}
            className="bg-surface text-text-primary text-xs font-semibold px-3 min-h-11 rounded-xl border border-border hover:border-primary focus:ring-1 focus:ring-primary motion-safe:transition-colors cursor-pointer shrink-0"
          >
            <option value="all">👥 All Genders</option>
            <option value="Male">👨 Male Students</option>
            <option value="Female">👩 Female Students</option>
          </select>

          <select id="seatsmatrixtoolbar_zonefilter_3"
            name="zoneFilter"
            aria-label="Filter seats by Zone / Hall"
            data-testid="manager-seats-zone-filter"
            value={zoneFilter}
            onChange={(e) => onZoneChange(e.target.value)}
            className="bg-surface text-text-primary text-xs font-semibold px-3 min-h-11 rounded-xl border border-border hover:border-primary focus:ring-1 focus:ring-primary motion-safe:transition-colors cursor-pointer shrink-0"
          >
            <option value="all">🏛️ All Zones / Halls</option>
            {zoneOptions.map((zone) => (
              <option key={zone} value={zone}>{zone}</option>
            ))}
          </select>

          {isFiltered && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 min-h-11 rounded-xl border border-danger bg-danger-bg text-danger-text hover:opacity-90 motion-safe:transition-opacity cursor-pointer shrink-0"
              title="Reset all filters"
              aria-label="Reset all filters"
            >
              <RotateCcw size={13} className="shrink-0 text-danger-text" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
