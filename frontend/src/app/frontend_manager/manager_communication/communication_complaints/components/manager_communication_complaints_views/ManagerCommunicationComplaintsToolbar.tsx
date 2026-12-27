'use client';
// RESPONSIBILITY: Render localized status filter tabs, search input, category select, and CSV/Excel/Print controls.

import {
  MANAGER_COMMUNICATION_COMPLAINT_TABS,
  MANAGER_COMMUNICATION_COMPLAINTS_LIMITS,
  MANAGER_COMPLAINT_CATEGORY_FILTERS,
} from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import type {
  ManagerCommunicationComplaintsComplaint,
  ManagerCommunicationComplaintsComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { AlertCircle, CheckCircle2, Clock, Download, FileSpreadsheet, Layers, Printer, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationComplaintsToolbarProps {
  tab: ManagerCommunicationComplaintsComplaintStatus | 'All';
  setTab: (tab: ManagerCommunicationComplaintsComplaintStatus | 'All') => void;
  allComplaints: ManagerCommunicationComplaintsComplaint[];
  kpisCounts?: { total: number; openCount: number; inProgressCount: number; resolvedCount: number } | null;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onExportExcel?: () => void;
  onPrint?: () => void;
  onResetPage: () => void;
}

const TAB_LABEL_KEYS: Record<string, string> = {
  All: 'all',
  Open: 'open',
  'In-Progress': 'in_progress',
  Resolved: 'resolved',
};

const TAB_CONFIG: Record<
  string,
  { icon: typeof Layers; iconClass: string; activeClass: string; badgeActiveClass: string }
> = {
  All: { icon: Layers, iconClass: 'text-primary-text', activeClass: 'bg-primary-subtle border-primary text-primary-text', badgeActiveClass: 'bg-card text-primary-text border-primary' },
  Open: { icon: AlertCircle, iconClass: 'text-danger-text', activeClass: 'bg-danger-bg border-danger text-danger-text', badgeActiveClass: 'bg-card text-danger-text border-danger' },
  'In-Progress': { icon: Clock, iconClass: 'text-warning-text', activeClass: 'bg-warning-bg border-warning text-warning-text', badgeActiveClass: 'bg-card text-warning-text border-warning' },
  Resolved: { icon: CheckCircle2, iconClass: 'text-success-text', activeClass: 'bg-success-bg border-success text-success-text', badgeActiveClass: 'bg-card text-success-text border-success' },
};

export function ManagerCommunicationComplaintsToolbar({
  tab,
  setTab,
  allComplaints,
  kpisCounts,
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
  onExportExcel,
  onPrint,
  onResetPage,
}: ManagerCommunicationComplaintsToolbarProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');

  return (
    <div className="flex flex-col gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {MANAGER_COMMUNICATION_COMPLAINT_TABS.map((item) => {
            const count = kpisCounts
              ? (item === 'All' ? kpisCounts.total : item === 'Open' ? kpisCounts.openCount : item === 'In-Progress' ? kpisCounts.inProgressCount : kpisCounts.resolvedCount)
              : (item === 'All' ? allComplaints.length : allComplaints.filter((c) => c.status === item).length);
            const isActive = tab === item;
            const config = TAB_CONFIG[item] ?? TAB_CONFIG.All;
            const TabIcon = config.icon;
            return (
              <button
                type="button"
                key={item}
                onClick={() => {
                  setTab(item);
                  onResetPage();
                }}
                aria-pressed={isActive}
                className={`inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap motion-safe:transition-colors cursor-pointer border ${
                  isActive
                    ? `${config.activeClass} font-bold`
                    : 'bg-card border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                <TabIcon size={14} className={isActive ? config.iconClass : 'text-text-secondary'} aria-hidden="true" />
                <span>{tUi(TAB_LABEL_KEYS[item] ?? 'all')}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-xs font-bold border ${
                    isActive ? config.badgeActiveClass : 'bg-surface border-border text-text-secondary'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 rounded-xl border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
              title={tUi('print_complaints_title')}
            >
              <Printer size={14} aria-hidden="true" />
              <span>{tUi('print_short')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-11 items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 rounded-xl border border-border bg-card hover:bg-success-bg hover:border-success hover:text-success-text motion-safe:transition-colors cursor-pointer"
            title={tUi('export_csv_title')}
          >
            <Download size={14} aria-hidden="true" />
            <span>{tUi('export_csv_short')}</span>
          </button>
          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 rounded-xl border border-success bg-success-bg text-success-text motion-safe:transition-colors cursor-pointer"
              title={tUi('export_excel_title')}
            >
              <FileSpreadsheet size={14} aria-hidden="true" />
              <span>{tUi('export_excel_short')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] flex items-center">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none z-10"
            aria-hidden="true"
          />
          <input
            id="complaints-search"
            name="searchQuery"
            maxLength={MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.SEARCH_MAX}
            type="search"
            aria-label={tUi('search_complaints_aria')}
            placeholder={tUi('search_complaints_placeholder')}
            className="min-h-11 pl-10 pr-10 text-xs sm:text-sm w-full rounded-xl bg-surface border border-border text-text-primary outline-none focus:border-border-focus"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              onResetPage();
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onResetPage();
              }}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-md z-10 cursor-pointer"
              aria-label={tUi('clear_search')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            id="complaints-category-filter"
            name="categoryFilter"
            aria-label={tUi('filter_by_category')}
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              onResetPage();
            }}
            className="min-h-11 text-xs sm:text-sm py-1.5 px-3 min-w-[170px] rounded-xl bg-surface border border-border text-text-primary outline-none focus:border-border-focus cursor-pointer w-full md:w-auto"
          >
            {MANAGER_COMPLAINT_CATEGORY_FILTERS.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {tUi(cat.labelKey)}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-danger-text hover:border-danger hover:bg-danger-bg cursor-pointer motion-safe:transition-colors whitespace-nowrap"
              title={tUi('reset_filters_title')}
            >
              <X size={14} aria-hidden="true" />
              <span>{tUi('reset_filters')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
