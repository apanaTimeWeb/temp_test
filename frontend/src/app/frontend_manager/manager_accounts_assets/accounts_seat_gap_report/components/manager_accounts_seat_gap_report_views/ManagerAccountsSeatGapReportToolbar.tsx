'use client';

import '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_styles/ManagerAccountsSeatGapReportStyles.css';
import { Clock,Moon,RotateCcw,Search,Sun,Sunrise,X } from 'lucide-react';

interface ManagerAccountsSeatGapReportToolbarProps {
  shiftFilter: string;
  onShiftChange: (shift: string) => void;
  statusFilter: string;
  onStatusChange: (status: string) => void;
  floorFilter: string;
  onFloorChange: (floor: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  floors: string[];
  counts: {
    all: number;
    morning: number;
    afternoon: number;
    night: number;
  };
  onResetFilters: () => void;
}

export function ManagerAccountsSeatGapReportToolbar({
  shiftFilter,
  onShiftChange,
  statusFilter,
  onStatusChange,
  floorFilter,
  onFloorChange,
  searchQuery,
  onSearchChange,
  floors,
  counts,
  onResetFilters,
}: ManagerAccountsSeatGapReportToolbarProps) {
  const isFiltered =
    shiftFilter !== 'all' ||
    statusFilter !== 'all' ||
    floorFilter !== 'all' ||
    searchQuery.trim() !== '';

  const shiftTabs = [
    { id: 'all', label: 'All Shifts', count: counts.all, icon: Clock, activeClass: 'sgr-pill-indigo-active' },
    { id: 'Morning', label: 'Morning', count: counts.morning, icon: Sunrise, activeClass: 'sgr-pill-emerald-active' },
    { id: 'Afternoon', label: 'Afternoon', count: counts.afternoon, icon: Sun, activeClass: 'sgr-pill-amber-active' },
    { id: 'Night', label: 'Night', count: counts.night, icon: Moon, activeClass: 'sgr-pill-purple-active' },
  ];

  return (
    <div className="flex flex-col gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border shadow-xs">
      {/* Top Row: Segmented Shift Pills with Glowing Color Halo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {shiftTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = shiftFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onShiftChange(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer ${
                  isActive
                    ? `${tab.activeClass} border shadow-sm`
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                <Icon size={14} className="shrink-0" />
                <span>{tab.label}</span>
                <span
                  className={`text-micro px-1.5 py-0.5 rounded-full font-bold motion-safe:transition-colors ${
                    isActive
                      ? tab.id === 'Afternoon'
                        ? 'bg-card text-warning-text'
                        : 'bg-card text-text-secondary dark:text-on-primary'
                      : 'bg-surface-highlight text-text-secondary'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {isFiltered && (
          <button
            type="button"
            onClick={onResetFilters}
            className="self-end sm:self-auto inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-danger hover:bg-danger-bg px-2.5 py-1.5 rounded-lg motion-safe:transition-colors cursor-pointer"
            title="Reset all active filters"
          >
            <RotateCcw size={12} />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Bottom Row: Search and Secondary Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        {/* Search Input with non-overlapping padding and clear button */}
        <div className="relative flex-1 flex items-center">
          <input maxLength={100}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search seat number, floor, or shift..."
            className="w-full text-xs rounded-xl bg-card border border-border py-2 !pl-10 !pr-9 text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-focus-ring focus:border-primary motion-safe:transition-all"
          />
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none z-10"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-text-secondary hover:text-text-primary rounded-md hover:bg-surface-hover motion-safe:transition-colors z-10"
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Status Filter & Floor Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring focus:border-primary cursor-pointer w-full sm:w-auto"
            aria-label="Filter by condition status"
          >
            <option value="all">All Statuses</option>
            <option value="vacant">Vacant Seats</option>
            <option value="maintenance">Under Maintenance</option>
          </select>

          <select
            value={floorFilter}
            onChange={(e) => onFloorChange(e.target.value)}
            className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring focus:border-primary cursor-pointer w-full sm:w-auto"
            aria-label="Filter by floor"
          >
            <option value="all">All Floors</option>
            {floors.map((f) => (
              <option key={f} value={f}>
                {f.toLowerCase().includes('floor') ? f : `${f} Floor`}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsSeatGapReportToolbar;
