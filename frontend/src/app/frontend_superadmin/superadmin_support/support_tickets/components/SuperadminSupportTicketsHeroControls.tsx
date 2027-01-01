'use client';

import React from 'react';
import { Download, FileSpreadsheet, Printer, RefreshCw, RotateCcw, Search, Ticket, X } from 'lucide-react';
import {
  SUPERADMIN_SUPPORT_TICKETS_FILTERS,
  SUPERADMIN_SUPPORT_TICKET_TYPES,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import type { SuperadminSupportTicketsFilter } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

interface SuperadminSupportTicketsHeroControlsProps {
  t: (key: string, values?: Record<string, string | number>) => string;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  priorityFilter: string;
  setPriorityFilter: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  filter: SuperadminSupportTicketsFilter;
  setFilter: (val: SuperadminSupportTicketsFilter) => void;
  hasActiveFilters: boolean;
  resetAllFilters: () => void;
  onOpenCreate: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  isExporting?: boolean;
  exportSampleTickets: () => void;
  exportSampleTicketsExcel: () => void;
  printTicketsRoster: () => void;
}

export default function SuperadminSupportTicketsHeroControls({
  t,
  searchQuery,
  setSearchQuery,
  priorityFilter,
  setPriorityFilter,
  categoryFilter,
  setCategoryFilter,
  filter,
  setFilter,
  hasActiveFilters,
  resetAllFilters,
  onOpenCreate,
  onRefresh,
  isRefreshing,
  isExporting,
  exportSampleTickets,
  exportSampleTicketsExcel,
  printTicketsRoster,
}: SuperadminSupportTicketsHeroControlsProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-danger bg-danger-bg px-3 py-1 text-xs font-semibold text-danger-text">
              <Ticket size={14} className="text-danger-text" aria-hidden="true" />
              <span>{t('COPY.HELPDESK_BADGE')}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-text-primary">{t('COPY.SAAS_SUPPORT_HELPDESK')}</h1>
            <p className="text-xs sm:text-sm text-text-secondary">{t('COPY.HELPDESK_SUBTITLE')}</p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0 motion-safe:active:scale-[0.97] disabled:opacity-60"
                title={t('COPY.REFRESH_TICKETS')}
              >
                <RefreshCw size={16} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
                <span className="hidden sm:inline">{isRefreshing ? t('COPY.REFRESHING') : t('COPY.REFRESH')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCreate}
              className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-xs font-bold text-on-primary shadow-sm hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-200 motion-safe:active:scale-[0.97] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Ticket size={16} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
              <span>{t('COPY.CREATE_SUPPORT_TICKET')}</span>
            </button>
            <button
              type="button"
              onClick={exportSampleTicketsExcel}
              disabled={isExporting}
              className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-success bg-success-bg hover:bg-surface-hover text-success-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0 motion-safe:active:scale-[0.97] disabled:opacity-60"
              title={t('COPY.EXPORT_EXCEL')}
            >
              <FileSpreadsheet size={16} className="text-success-text" aria-hidden="true" />
              <span className="hidden md:inline">{t('COPY.EXPORT_EXCEL')}</span>
            </button>
            <button
              type="button"
              onClick={printTicketsRoster}
              disabled={isExporting}
              className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary bg-primary-subtle hover:bg-surface-hover text-primary-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0 motion-safe:active:scale-[0.97] disabled:opacity-60"
              title={t('COPY.PRINT_ROSTER')}
            >
              <Printer size={16} className="text-primary-text" aria-hidden="true" />
              <span className="hidden md:inline">{t('COPY.PRINT_ROSTER')}</span>
            </button>
            <button
              type="button"
              onClick={exportSampleTickets}
              disabled={isExporting}
              className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0 motion-safe:active:scale-[0.97] disabled:opacity-60"
              title={t('COPY.EXPORT_CSV')}
            >
              <Download size={16} className="text-text-secondary" aria-hidden="true" />
              <span className="hidden md:inline">{t('COPY.EXPORT_CSV')}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card">
        <div className="relative flex-1 min-w-0">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input id="sup-support-tickets-hero-controls-search-query" name="sup-support-tickets-hero-controls-search-query"
            type="text"
            aria-label={t('COPY.SEARCH_PLACEHOLDER')}
            placeholder={t('COPY.SEARCH_PLACEHOLDER')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-11 pl-9 pr-10 py-2 text-xs rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus motion-safe:transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="absolute right-1 top-1/2 -translate-y-1/2 min-h-9 min-w-9 inline-flex items-center justify-center rounded text-text-secondary hover:text-text-primary cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select id="sup-support-tickets-hero-controls-priority-filter" name="sup-support-tickets-hero-controls-priority-filter"
            aria-label="Filter tickets by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="min-h-11 text-xs rounded-lg border border-border bg-input px-3 py-2 text-text-primary outline-none focus:border-border-focus cursor-pointer"
          >
            <option value="all">{t('COPY.ALL_PRIORITIES')}</option>
            <option value="urgent">{t('COPY.PRIORITY_URGENT')}</option>
            <option value="high">{t('COPY.PRIORITY_HIGH')}</option>
            <option value="medium">{t('COPY.PRIORITY_MEDIUM')}</option>
            <option value="low">{t('COPY.PRIORITY_LOW')}</option>
          </select>

          <select id="sup-support-tickets-hero-controls-category-filter" name="sup-support-tickets-hero-controls-category-filter"
            aria-label="Filter tickets by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-11 text-xs rounded-lg border border-border bg-input px-3 py-2 text-text-primary outline-none focus:border-border-focus cursor-pointer max-w-[180px] truncate"
          >
            <option value="all">{t('COPY.ALL_CATEGORIES')}</option>
            {SUPERADMIN_SUPPORT_TICKET_TYPES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select id="sup-support-tickets-hero-controls-filter" name="sup-support-tickets-hero-controls-filter"
            aria-label="Filter tickets by status"
            value={filter}
            onChange={(e) => setFilter(e.target.value as SuperadminSupportTicketsFilter)}
            className="min-h-11 text-xs rounded-lg border border-border bg-input px-3 py-2 text-text-primary outline-none focus:border-border-focus cursor-pointer"
          >
            {SUPERADMIN_SUPPORT_TICKETS_FILTERS.map((st) => (
              <option key={st} value={st}>{t('COPY.STATUS_FILTER_LABEL', { status: st })}</option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="min-h-11 inline-flex items-center gap-1.5 text-xs text-danger-text hover:opacity-80 px-3 py-2 rounded-lg border border-danger bg-danger-bg cursor-pointer"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>{t('COPY.RESET')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
