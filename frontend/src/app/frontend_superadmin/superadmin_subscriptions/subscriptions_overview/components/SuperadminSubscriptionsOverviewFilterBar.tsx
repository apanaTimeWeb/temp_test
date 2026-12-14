'use client';
// RESPONSIBILITY: Filter, search, and export toolbar for SaaS subscriptions overview (< 150 lines).
import { Search, X, RotateCcw, Download, FileSpreadsheet, Printer } from 'lucide-react';

interface SuperadminSubscriptionsOverviewFilterBarProps {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  onReset: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
  filteredCount: number;
  totalCount: number;
}

export default function SuperadminSubscriptionsOverviewFilterBar({
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  onReset,
  onExportCsv,
  onExportExcel,
  onPrint,
  filteredCount,
  totalCount,
}: SuperadminSubscriptionsOverviewFilterBarProps) {
  const hasActiveFilters = searchQuery !== '' || statusFilter !== 'all';

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-border bg-card shadow-card flex-wrap">
      {/* Search Input */}
      <div className="relative flex-1 min-w-[200px]">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" />
        <input maxLength={100}
          type="search"
          placeholder="Search tenant, plan, contact..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-8 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus"
        />
        {searchQuery && (
          <button type="button" onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary">
            <X size={12} />
          </button>
        )}
      </div>

      {/* Status Filter Dropdown */}
      <select
        aria-label="Filter by subscription status"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className="rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:outline-none cursor-pointer"
      >
        <option value="all">All Subscription Statuses</option>
        <option value="Active">Active</option>
        <option value="Trial">Trial</option>
        <option value="Grace Period">Grace Period</option>
        <option value="Past Due">Past Due</option>
        <option value="Suspended">Suspended</option>
        <option value="Cancelled">Cancelled</option>
        <option value="Expired">Expired</option>
      </select>

      {/* Reset */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="p-1.5 rounded-lg text-danger-text hover:bg-surface-hover bg-danger-bg border border-danger cursor-pointer"
          title="Reset filters"
        >
          <RotateCcw size={12} />
        </button>
      )}

      {/* Export & Print */}
      <div className="flex items-center gap-1.5 flex-wrap ml-auto">
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold cursor-pointer"
          title="Export filtered subscribers to CSV"
        >
          <Download size={12} />
          <span>CSV</span>
        </button>
        <button
          type="button"
          onClick={onExportExcel}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-success bg-success-bg text-success-text hover:bg-surface-hover text-xs font-semibold cursor-pointer"
          title="Export filtered subscribers to Excel (.xls)"
        >
          <FileSpreadsheet size={12} />
          <span>Excel</span>
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-border bg-surface text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer"
          title="Print Subscriptions Report"
        >
          <Printer size={12} />
          <span>Print</span>
        </button>
        <span className="text-xs text-text-primary font-medium px-2 py-1 rounded-lg bg-card border border-border/50">
          {filteredCount} of {totalCount}
        </span>
      </div>
    </div>
  );
}
