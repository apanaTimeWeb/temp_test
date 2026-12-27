'use client';
// RESPONSIBILITY: Segmented status filter tabs, debounced search input, category select, and reset button.

import { MANAGER_ASSETS_REGISTER_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import { Archive, CheckCircle2, Package, RotateCcw, Search, Wrench, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAssetsRegisterToolbarProps {
  statusFilter: string;
  onStatusChange: (status: string) => void;
  categoryFilter: string;
  onCategoryChange: (category: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  categories: string[];
  categoryLabel: (category: string) => string;
  counts: {
    all: number;
    active: number;
    maintenance: number;
    disposed: number;
  };
  isCapped?: boolean;
  onResetFilters: () => void;
}

export function ManagerAssetsRegisterToolbar({
  statusFilter,
  onStatusChange,
  categoryFilter,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  categories,
  categoryLabel,
  counts,
  isCapped = false,
  onResetFilters,
}: ManagerAssetsRegisterToolbarProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const isFiltered =
    statusFilter !== 'all' || categoryFilter !== 'all' || searchQuery.trim() !== '';

  const statusTabs = [
    {
      id: 'all',
      label: tUi('tab_all'),
      count: counts.all,
      icon: Package,
      activeClass: 'shadow-card bg-primary border-primary text-on-primary',
    },
    {
      id: 'active',
      label: tUi('tab_active'),
      count: counts.active,
      icon: CheckCircle2,
      activeClass: 'shadow-card bg-success border-success text-on-success',
    },
    {
      id: 'maintenance',
      label: tUi('tab_maintenance'),
      count: counts.maintenance,
      icon: Wrench,
      activeClass: 'shadow-card bg-warning border-warning text-on-warning',
    },
    {
      id: 'disposed',
      label: tUi('tab_disposed'),
      count: counts.disposed,
      icon: Archive,
      activeClass: 'shadow-card bg-text-secondary border-text-secondary text-on-primary',
    },
  ];

  return (
    <div className="flex flex-col gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
          role="tablist"
          aria-label={tUi('status_tabs_aria')}
        >
          {statusTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onStatusChange(tab.id)}
                className={`inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive
                    ? `${tab.activeClass} border shadow-card`
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                <Icon size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                    isActive ? 'bg-card text-text-primary' : 'bg-surface text-text-secondary'
                  }`}
                >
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
            className="self-end sm:self-auto inline-flex min-h-11 items-center gap-1.5 text-xs text-text-secondary hover:text-danger-text hover:bg-danger-bg px-3 py-2 rounded-lg motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            title={tUi('reset_filters_title')}
          >
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('reset_filters')}</span>
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 flex items-center">
          <Search
            size={16}
            strokeWidth={2}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none z-10"
            aria-hidden="true"
          />
          <input
            id="assets-register-search"
            name="searchQuery"
            maxLength={MANAGER_ASSETS_REGISTER_LIMITS.SEARCH_MAX}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={tUi('search_placeholder')}
            aria-label={tUi('search_aria')}
            className="w-full min-h-11 text-xs rounded-xl bg-card border border-border py-2 pl-10 pr-11 text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-border-focus focus:border-primary motion-safe:transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-md hover:bg-surface-hover motion-safe:transition-colors z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              aria-label={tUi('clear_search')}
            >
              <X size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            id="assets-register-category-filter"
            name="categoryFilter"
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="min-h-11 rounded-xl border border-border bg-card px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus focus:border-primary cursor-pointer w-full sm:w-auto"
            aria-label={tUi('filter_category_aria')}
          >
            <option value="all">{tUi('all_categories')}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(c)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default ManagerAssetsRegisterToolbar;
