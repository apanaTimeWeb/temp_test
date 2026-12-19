'use client';

import React from 'react';
import { Download, FileSpreadsheet, Printer, RefreshCw, RotateCcw, Search, Ticket, X } from 'lucide-react';
import { SUPERADMIN_SUPPORT_TICKETS_FILTERS, SUPERADMIN_SUPPORT_TICKET_TYPES } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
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
  exportSampleTickets,
  exportSampleTicketsExcel,
  printTicketsRoster,
}: SuperadminSupportTicketsHeroControlsProps) {
  return (
    <div className="space-y-4">
      {/* Hero Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-danger-border bg-danger-bg px-3 py-1 text-xs font-semibold text-danger-text">
              <Ticket size={13} className="text-danger-text" />
              <span>SaaS Platform & Software Helpdesk</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-text-primary">{t('COPY.SAAS_SUPPORT_HELPDESK')}</h1>
            <p className="text-xs sm:text-sm text-text-secondary">
              Dedicated technical helpline for Library Owners, Admins & Managers — Software bugs, UPI payment issues, Biometric QR sync, and platform billing.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0 motion-safe:active:scale-[0.97] disabled:opacity-60"
                title="Refresh support tickets"
              >
                <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
                <span className="hidden sm:inline">{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-xs font-bold text-on-primary shadow-card hover:bg-primary motion-safe:transition-all motion-safe:duration-200 motion-safe:active:scale-[0.97] cursor-pointer whitespace-nowrap shrink-0 group"
            >
              <div className="p-1 rounded-lg bg-surface text-on-primary group-hover:scale-110 motion-safe:transition-transform">
                <Ticket size={14} strokeWidth={2.4} />
              </div>
              <span>Create Support Ticket</span>
            </button>
            <button
              type="button"
              onClick={exportSampleTicketsExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-success-border bg-success-bg hover:bg-surface-hover text-success-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0 motion-safe:active:scale-[0.97]"
              title="Download support tickets Excel table (.xls)"
            >
              <FileSpreadsheet size={14} className="text-success-text" />
              <span className="hidden md:inline">Export Excel</span>
            </button>
            <button
              type="button"
              onClick={printTicketsRoster}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-primary-border bg-primary-subtle hover:bg-surface-hover text-primary-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0 motion-safe:active:scale-[0.97]"
              title="Print support tickets roster"
            >
              <Printer size={14} className="text-primary-text" />
              <span className="hidden md:inline">Print Roster</span>
            </button>
            <button
              type="button"
              onClick={exportSampleTickets}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0 motion-safe:active:scale-[0.97]"
              title="Download sample CSV of visible tickets"
            >
              <Download size={14} className="text-text-secondary" />
              <span className="hidden md:inline">Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card">
        <div className="relative flex-1 min-w-0">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            type="text"
            aria-label="Search support tickets"
            placeholder="Search tickets by ID, subject, tenant, assignee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus motion-safe:transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Filter tickets by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs rounded-lg border border-border bg-input px-2.5 py-1.5 text-text-primary outline-none focus:border-border-focus cursor-pointer"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            aria-label="Filter tickets by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs rounded-lg border border-border bg-input px-2.5 py-1.5 text-text-primary outline-none focus:border-border-focus cursor-pointer max-w-[140px] truncate"
          >
            <option value="all">All Categories</option>
            {SUPERADMIN_SUPPORT_TICKET_TYPES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter tickets by status"
            value={filter}
            onChange={(e) => setFilter(e.target.value as SuperadminSupportTicketsFilter)}
            className="text-xs rounded-lg border border-border bg-input px-2.5 py-1.5 text-text-primary outline-none focus:border-border-focus cursor-pointer"
          >
            {SUPERADMIN_SUPPORT_TICKETS_FILTERS.map((st) => (
              <option key={st} value={st}>
                Status: {st}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 text-xs text-danger-text hover:opacity-80 px-2 py-1 rounded-lg border border-danger-border bg-danger-bg cursor-pointer"
            >
              <RotateCcw size={11} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
