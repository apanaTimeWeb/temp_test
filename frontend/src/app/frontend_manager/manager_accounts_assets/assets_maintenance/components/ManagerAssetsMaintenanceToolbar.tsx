'use client';
// RESPONSIBILITY: Status tabs, debounced search input, priority/type selects, and reset control.
import { MANAGER_MAINTENANCE_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';
import { CheckCircle2, Clock, ListFilter, RotateCcw, Search, Wrench, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  statusFilter: string;
  onStatusChange: (status: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  priorityFilter: string;
  onPriorityChange: (priority: string) => void;
  typeFilter: string;
  onTypeChange: (type: string) => void;
  counts: { all: number; pending: number; inProgress: number; completed: number };
  isCapped?: boolean;
  onResetFilters: () => void;
}

export function ManagerAssetsMaintenanceToolbar({
  statusFilter, onStatusChange, searchQuery, onSearchChange, priorityFilter, onPriorityChange,
  typeFilter, onTypeChange, counts, isCapped = false, onResetFilters,
}: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const isFiltered = statusFilter !== 'all' || searchQuery.trim() !== '' || priorityFilter !== 'all' || typeFilter !== 'all';

  const statusTabs = [
    { id: 'all', label: tUi('all_tickets'), count: counts.all, icon: ListFilter, activeClass: 'bg-primary border-primary text-on-primary' },
    { id: 'pending', label: tUi('pending'), count: counts.pending, icon: Clock, activeClass: 'bg-warning border-warning text-on-warning' },
    { id: 'in-progress', label: tUi('in_progress'), count: counts.inProgress, icon: Wrench, activeClass: 'bg-info border-info text-on-info' },
    { id: 'completed', label: tUi('completed'), count: counts.completed, icon: CheckCircle2, activeClass: 'bg-success border-success text-on-success' },
  ];

  return (
    <div className="flex flex-col gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0" role="group" aria-label={tUi('status')}>
          {statusTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onStatusChange(tab.id)}
                className={`inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive ? `${tab.activeClass} border font-bold` : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                <Icon size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                <span className="text-xs px-1.5 py-0.5 rounded-full font-bold bg-card text-text-primary border border-border">
                  {isCapped && tab.id === 'all' ? `${tab.count.toLocaleString('en-IN')}+` : tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {isFiltered && (
          <button
            type="button"
            onClick={onResetFilters}
            className="self-start sm:self-auto inline-flex min-h-11 items-center gap-1.5 text-xs text-text-secondary hover:text-danger-text hover:bg-danger-bg px-3 py-2 rounded-lg cursor-pointer"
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
            id="maintenance-search"
            name="searchQuery"
            maxLength={MANAGER_MAINTENANCE_LIMITS.SEARCH_MAX}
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
              aria-label={tUi('clear_search')}
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-md hover:bg-surface-hover z-10"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
          <select id="maintenance-priority-filter" name="priorityFilter" value={priorityFilter} onChange={(e) => onPriorityChange(e.target.value)} aria-label={tUi('filter_by_priority_aria')} className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer w-full sm:w-auto">
            <option value="all">{tUi('all_priorities')}</option>
            <option value="routine">{tUi('priority_routine')}</option>
            <option value="urgent">{tUi('priority_urgent')}</option>
            <option value="emergency">{tUi('priority_emergency')}</option>
          </select>

          <select id="maintenance-type-filter" name="typeFilter" value={typeFilter} onChange={(e) => onTypeChange(e.target.value)} aria-label={tUi('filter_by_type_aria')} className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer w-full sm:w-auto">
            <option value="all">{tUi('all_service_types')}</option>
            <option value="preventive">{tUi('type_preventive')}</option>
            <option value="breakdown">{tUi('type_breakdown')}</option>
            <option value="inspection">{tUi('type_inspection')}</option>
          </select>
        </div>
      </div>
    </div>
  );
}

export default ManagerAssetsMaintenanceToolbar;
