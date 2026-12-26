'use client';

import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { isLockerDateExpired } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementFormatting';
import { ChevronDown, RotateCcw, Search, X } from 'lucide-react';

interface ManagerLockersManagementToolbarProps {
  lockers: Locker[];
  isError?: boolean;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  mainTableSearch: string;
  setMainTableSearch: (val: string) => void;
  tManagerUi: (key: string, values?: Record<string, string | number | Date>) => string;
}

export function ManagerLockersManagementToolbar({
  lockers,
  isError = false,
  statusFilter,
  setStatusFilter,
  mainTableSearch,
  setMainTableSearch,
  tManagerUi,
}: ManagerLockersManagementToolbarProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-0.5">
      {/* Interactive Status KPI Counter Pills with Semantic Color Active States */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {([
          {
            id: 'all',
            label: tManagerUi('all_statuses'),
            count: lockers.length,
            activeClass: 'bg-primary text-on-primary ring-1 ring-primary shadow-card',
            activeBadge: 'bg-card text-text-primary',
            inactiveClass: 'bg-surface border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover',
            inactiveBadge: 'bg-surface-highlight text-text-secondary',
            dotColor: null,
          },
          {
            id: 'Free',
            label: tManagerUi('free'),
            count: lockers.filter((l) => l.status === 'Free').length,
            activeClass: 'bg-success text-on-success ring-1 ring-success shadow-card hover:opacity-90',
            activeBadge: 'bg-card text-text-primary',
            inactiveClass: 'bg-surface border border-border text-text-secondary hover:text-success hover:border-success hover:bg-success-bg',
            inactiveBadge: 'bg-success-bg text-success',
            dotColor: 'bg-success',
          },
          {
            id: 'Occupied',
            label: tManagerUi('occupied'),
            count: lockers.filter((l) => l.status === 'Occupied').length,
            activeClass: 'bg-danger text-on-danger ring-1 ring-danger shadow-card hover:opacity-90',
            activeBadge: 'bg-card text-text-primary',
            inactiveClass: 'bg-surface border border-border text-text-secondary hover:text-danger hover:border-danger hover:bg-danger-bg',
            inactiveBadge: 'bg-danger-bg text-danger',
            dotColor: 'bg-danger',
          },
          {
            id: 'Expired',
            label: 'Expired Plan',
            count: lockers.filter(
              (l) =>
                (l.status as string) === 'Expired' ||
                (((l.status as string) === 'Occupied' || (l.status as string) === 'Expired') &&
                  isLockerDateExpired(l.expiryDate)),
            ).length,
            activeClass: 'bg-warning text-on-warning ring-1 ring-warning shadow-card hover:opacity-90',
            activeBadge: 'bg-card text-text-primary',
            inactiveClass: 'bg-surface border border-border text-text-secondary hover:text-warning hover:border-warning hover:bg-warning-bg',
            inactiveBadge: 'bg-warning-bg text-warning',
            dotColor: 'bg-warning',
          },
          {
            id: 'Maintenance',
            label: tManagerUi('maintenance'),
            count: lockers.filter((l) => l.status === 'Maintenance').length,
            activeClass: 'bg-warning text-on-warning ring-1 ring-warning shadow-card hover:opacity-90',
            activeBadge: 'bg-card text-text-primary',
            inactiveClass: 'bg-surface border border-border text-text-secondary hover:text-warning hover:border-warning hover:bg-warning-bg',
            inactiveBadge: 'bg-warning-bg text-warning',
            dotColor: 'bg-warning',
          },
        ] as const).map((tab) => {
          const isActive = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              aria-pressed={isActive}
              className={`inline-flex items-center gap-2 min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer ${isActive ? tab.activeClass : tab.inactiveClass
                }`}
            >
              {tab.dotColor && !isActive && (
                <span className={`w-2 h-2 rounded-full ${tab.dotColor} shrink-0`} />
              )}
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${isActive ? tab.activeBadge : tab.inactiveBadge
                  }`}
              >
                {isError ? '—' : tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 sm:w-72 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input
            id="lockers-search-input"
            name="search"
            maxLength={100}
            type="search"
            placeholder="Search locker ID, student name, or Smart ID..."
            className="mgr-input !pl-10 !pr-9 text-xs w-full min-h-11 rounded-xl border border-border bg-surface text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary"
            value={mainTableSearch}
            onChange={(e) => setMainTableSearch(e.target.value)}
          />
          {mainTableSearch.trim() !== '' && (
            <button
              type="button"
              onClick={() => setMainTableSearch('')}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary p-0.5 rounded cursor-pointer"
              title="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="relative w-36">
          <select id="lockersmanagementtoolbar_statusfilter_1"
            name="statusFilter"
            aria-label={tManagerUi('filter_by_status')}
            className="mgr-input text-xs w-full min-h-11 pr-8 appearance-none cursor-pointer rounded-xl bg-surface"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">{tManagerUi('all_statuses')}</option>
            <option value="Free">{tManagerUi('free')}</option>
            <option value="Occupied">{tManagerUi('occupied')}</option>
            <option value="Maintenance">{tManagerUi('maintenance')}</option>
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
        </div>

        {(statusFilter !== 'all' || mainTableSearch.trim() !== '') && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setMainTableSearch('');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer min-h-11"
            title="Reset filters"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}

