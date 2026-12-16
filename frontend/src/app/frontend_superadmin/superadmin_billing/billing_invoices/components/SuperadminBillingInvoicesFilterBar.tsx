'use client';
// RESPONSIBILITY: Filter, search, and export toolbar for SuperAdmin billing invoices (< 150 lines).
import { Search, X, RotateCcw, Download, FileSpreadsheet, Printer } from 'lucide-react';

interface SuperadminBillingInvoicesFilterBarProps {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  methodFilter: string;
  setMethodFilter: (v: string) => void;
  onReset: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
  filteredCount: number;
  totalCount: number;
}

export default function SuperadminBillingInvoicesFilterBar({
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  methodFilter,
  setMethodFilter,
  onReset,
  onExportCsv,
  onExportExcel,
  onPrint,
  filteredCount,
  totalCount,
}: SuperadminBillingInvoicesFilterBarProps) {
  const hasActiveFilters = searchQuery !== '' || statusFilter !== 'all' || methodFilter !== 'all';

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3.5 rounded-2xl border border-border bg-card shadow-card flex-wrap">
      {/* Search Bar */}
      <div className="relative flex-1 min-w-[200px]">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" />
        <input maxLength={120}
          type="search"
          placeholder="Search invoice ID, tenant..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-8 py-1.5 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus"
        />
        {searchQuery && (
          <button type="button" onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer" aria-label="Clear search">
            <X size={12} />
          </button>
        )}
      </div>

      {/* Status Filter */}
      <select
        aria-label="Filter by payment status"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className="rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
      >
        <option value="all" className="bg-popover text-text-primary">All Payment Statuses</option>
        <option value="Paid" className="bg-popover text-text-primary">Paid</option>
        <option value="Overdue" className="bg-popover text-text-primary">Overdue</option>
        <option value="Pending" className="bg-popover text-text-primary">Pending</option>
        <option value="Partially Paid" className="bg-popover text-text-primary">Partially Paid</option>
        <option value="Failed" className="bg-popover text-text-primary">Failed</option>
        <option value="Refunded" className="bg-popover text-text-primary">Refunded</option>
      </select>

      {/* Method Filter */}
      <select
        aria-label="Filter by payment method"
        value={methodFilter}
        onChange={(e) => setMethodFilter(e.target.value)}
        className="rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
      >
        <option value="all" className="bg-popover text-text-primary">All Payment Methods</option>
        <option value="UPI" className="bg-popover text-text-primary">UPI</option>
        <option value="Card" className="bg-popover text-text-primary">Card</option>
        <option value="NetBanking" className="bg-popover text-text-primary">Net Banking</option>
        <option value="Bank Transfer" className="bg-popover text-text-primary">Bank Transfer</option>
      </select>

      {/* Reset Button */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="p-1.5 rounded-lg text-danger-text bg-danger-bg border border-border hover:opacity-90 cursor-pointer self-start sm:self-auto"
          title="Clear all filters"
          aria-label="Clear all filters"
        >
          <RotateCcw size={12} />
        </button>
      )}

      {/* Export & Print Tools */}
      <div className="flex items-center gap-1.5 flex-wrap sm:ml-auto">
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all"
          title="Export filtered invoices to CSV"
        >
          <Download size={12} />
          <span>CSV</span>
        </button>
        <button
          type="button"
          onClick={onExportExcel}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-border bg-success-bg text-success-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:transition-all"
          title="Export filtered invoices to Excel (.xls)"
        >
          <FileSpreadsheet size={12} />
          <span>Excel</span>
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all"
          title="Print Invoices Summary Report"
        >
          <Printer size={12} />
          <span>Print</span>
        </button>
        <span className="text-xs text-text-secondary font-medium px-2 py-1 rounded-lg bg-input border border-border">
          {filteredCount} of {totalCount}
        </span>
      </div>
    </div>
  );
}
