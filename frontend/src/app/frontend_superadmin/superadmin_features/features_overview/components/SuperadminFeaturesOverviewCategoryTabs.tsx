// RESPONSIBILITY: Category tabs, search bar, and grid/table view toggle.
import React from 'react';
import { Search, LayoutGrid, Table2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SUPERADMIN_FEATURES_OVERVIEW_CONSTANTS } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';

interface CategoryTabsProps {
  categoryFilter: string;
  searchQuery: string;
  viewMode: 'grid' | 'table';
  totalCount: number;
  filteredCount: number;
  onCategoryChange: (cat: string) => void;
  onSearchChange: (query: string) => void;
  onViewModeChange: (mode: 'grid' | 'table') => void;
}

export default function SuperadminFeaturesOverviewCategoryTabs({
  categoryFilter,
  searchQuery,
  viewMode,
  totalCount,
  filteredCount,
  onCategoryChange,
  onSearchChange,
  onViewModeChange,
}: CategoryTabsProps) {
  const t = useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY');
  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-card space-y-3.5">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Bar */}
        <div className="relative max-w-md w-full">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input maxLength={100}
            id="features-overview-search"
            name="features_search"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('search_placeholder', { count: totalCount })}
            aria-label={t('search_aria')}
            className="w-full pl-10 pr-3.5 py-2 text-xs sm:text-sm rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-hidden focus:ring-2 focus:ring-focus-ring motion-safe:transition-colors"
          />
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-3 self-end md:self-auto">
          <span className="text-xs text-text-secondary font-medium">
            {t('showing_prefix')} <strong className="text-text-primary">{filteredCount}</strong> {t('showing_of', { total: totalCount })}
          </span>
          <div className="flex items-center p-1 rounded-xl border border-border bg-surface shadow-card">
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label={t('view_grid')}
              className={`min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                viewMode === 'grid'
                  ? 'bg-primary text-on-primary shadow-card'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
              title={t('view_grid')}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              aria-label={t('view_table')}
              className={`min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                viewMode === 'table'
                  ? 'bg-primary text-on-primary shadow-card'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
              title={t('view_table')}
            >
              <Table2 size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {SUPERADMIN_FEATURES_OVERVIEW_CONSTANTS.CATEGORIES.map((cat) => {
          const isActive = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onCategoryChange(cat.id)}
              className={`min-h-11 px-3.5 py-1.5 text-xs rounded-xl font-bold whitespace-nowrap motion-safe:transition-all cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                isActive
                  ? 'bg-primary text-on-primary border-border-focus shadow-card'
                  : 'border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {cat.id === 'all' ? t('all_modules_label', { count: totalCount }) : cat.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}