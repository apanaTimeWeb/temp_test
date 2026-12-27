'use client';
// RESPONSIBILITY: Shift filter tabs, debounced search input, status/floor selects, and reset control.
import { MANAGER_SEAT_GAP_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import { Clock, Moon, RotateCcw, Search, Sun, Sunrise, Sunset, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface SeatGapShiftTabOption {
  id: string;
  label: string;
  count: number;
}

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
  counts: { all: number; morning: number; afternoon: number; evening?: number; fullDay?: number; night: number };
  shiftOptions?: SeatGapShiftTabOption[];
  onResetFilters: () => void;
}

function getShiftVisual(id: string) {
  const key = id.toLowerCase();
  if (key === 'all') return { icon: Clock, activeClass: 'bg-primary border-primary text-on-primary' };
  if (key.includes('morning')) return { icon: Sunrise, activeClass: 'bg-success border-success text-on-success' };
  if (key.includes('afternoon')) return { icon: Sun, activeClass: 'bg-warning border-warning text-on-warning' };
  if (key.includes('evening')) return { icon: Sunset, activeClass: 'bg-info border-info text-on-info' };
  if (key.includes('night')) return { icon: Moon, activeClass: 'bg-purple-bg border-purple-text text-purple-text' };
  return { icon: Clock, activeClass: 'bg-info border-info text-on-info' };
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
  shiftOptions,
  onResetFilters,
}: ManagerAccountsSeatGapReportToolbarProps) {
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');
  const isFiltered = shiftFilter !== 'all' || statusFilter !== 'all' || floorFilter !== 'all' || searchQuery.trim() !== '';

  const fallbackTabs: SeatGapShiftTabOption[] = [
    { id: 'all', label: tUi('all_shifts'), count: counts.all },
    { id: 'Morning', label: tUi('morning'), count: counts.morning },
    { id: 'Afternoon', label: tUi('afternoon'), count: counts.afternoon },
    { id: 'Evening', label: tUi('evening'), count: counts.evening ?? 0 },
    { id: 'Full Day', label: tUi('full_day'), count: counts.fullDay ?? 0 },
    ...(counts.night > 0 ? [{ id: 'Night', label: tUi('night'), count: counts.night }] : []),
  ];
  const shiftTabs = shiftOptions && shiftOptions.length > 0 ? shiftOptions : fallbackTabs;

  return (
    <div className="flex flex-col gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0" role="group" aria-label={tUi('shift')}>
          {shiftTabs.map((tab) => {
            const visual = getShiftVisual(tab.id);
            const Icon = visual.icon;
            const isActive = shiftFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onShiftChange(tab.id)}
                className={`inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive
                    ? `${visual.activeClass} border font-bold`
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                <Icon size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                <span className="text-xs px-1.5 py-0.5 rounded-full font-bold bg-card text-text-primary border border-border">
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
            className="self-start sm:self-auto inline-flex min-h-11 items-center gap-1.5 text-xs text-text-secondary hover:text-danger-text hover:bg-danger-bg px-3 py-2 rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('reset_filters')}</span>
          </button>
        )}
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1 flex items-center">
          <Search size={18} strokeWidth={2} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none z-10" aria-hidden="true" />
          <input
            id="seat-gap-search"
            name="searchQuery"
            maxLength={MANAGER_SEAT_GAP_LIMITS.SEARCH_MAX}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={tUi('search_placeholder')}
            placeholder={tUi('search_placeholder')}
            className="w-full min-h-11 text-xs rounded-xl bg-input border border-border py-2 pl-11 pr-12 text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-md hover:bg-surface-hover cursor-pointer z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              aria-label={tUi('clear_search')}
              title={tUi('clear_search')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
          <select
            id="seat-gap-status-filter"
            name="statusFilter"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer w-full sm:w-auto"
            aria-label={tUi('filter_by_status_aria')}
          >
            <option value="all">{tUi('all_statuses')}</option>
            <option value="vacant">{tUi('vacant_seats')}</option>
            <option value="maintenance">{tUi('under_maintenance')}</option>
          </select>

          <select
            id="seat-gap-floor-filter"
            name="floorFilter"
            value={floorFilter}
            onChange={(e) => onFloorChange(e.target.value)}
            className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer w-full sm:w-auto"
            aria-label={tUi('filter_by_floor_aria')}
          >
            <option value="all">{tUi('all_floors')}</option>
            {floors.filter(Boolean).map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsSeatGapReportToolbar;
