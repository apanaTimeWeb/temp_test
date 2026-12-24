'use client';

// RESPONSIBILITY: Filter, search, and export toolbar for SuperAdmin billing invoices with EN/HI i18n.
import { useTranslations } from 'next-intl';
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
  searchQuery, setSearchQuery, statusFilter, setStatusFilter, methodFilter, setMethodFilter,
  onReset, onExportCsv, onExportExcel, onPrint, filteredCount, totalCount,
}: SuperadminBillingInvoicesFilterBarProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const hasActiveFilters = searchQuery !== '' || statusFilter !== 'all' || methodFilter !== 'all';

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3.5 rounded-2xl border border-border bg-card shadow-card flex-wrap">
      <div className="relative flex-1 min-w-48">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
        <input
          id="billing-invoices-search"
          name="billing-invoices-search"
          maxLength={120}
          type="search"
          aria-label={tCopy('INVOICES.FILTER_SEARCH_PLACEHOLDER')}
          placeholder={tCopy('INVOICES.FILTER_SEARCH_PLACEHOLDER')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full min-h-11 pl-9 pr-11 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-focus-ring"
        />
        {searchQuery && (
          <button type="button" onClick={() => setSearchQuery('')} className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer" aria-label={tCopy('INVOICES.FILTER_CLEAR_SEARCH')}>
            <X size={14} />
          </button>
        )}
      </div>

      <select id="billing-invoices-status" name="billing-invoices-status" aria-label={tCopy('INVOICES.FILTER_STATUS_ARIA')} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer">
        <option value="all" className="bg-popover text-text-primary">{tCopy('INVOICES.FILTER_ALL_STATUSES')}</option>
        <option value="Paid" className="bg-popover text-text-primary">{tCopy('COPY.PAID')}</option>
        <option value="Overdue" className="bg-popover text-text-primary">{tCopy('COPY.OVERDUE')}</option>
        <option value="Pending" className="bg-popover text-text-primary">{tCopy('INVOICES.STATUS_PENDING')}</option>
        <option value="Partially Paid" className="bg-popover text-text-primary">{tCopy('INVOICES.STATUS_PARTIALLY_PAID')}</option>
        <option value="Failed" className="bg-popover text-text-primary">{tCopy('INVOICES.STATUS_FAILED')}</option>
        <option value="Refunded" className="bg-popover text-text-primary">{tCopy('INVOICES.STATUS_REFUNDED')}</option>
      </select>

      <select id="billing-invoices-method" name="billing-invoices-method" aria-label={tCopy('INVOICES.FILTER_METHOD_ARIA')} value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer">
        <option value="all" className="bg-popover text-text-primary">{tCopy('INVOICES.FILTER_ALL_METHODS')}</option>
        <option value="UPI" className="bg-popover text-text-primary">UPI</option>
        <option value="Card" className="bg-popover text-text-primary">Card</option>
        <option value="NetBanking" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_NETBANKING_LABEL')}</option>
        <option value="Bank Transfer" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_BANK_TRANSFER_LABEL')}</option>
      </select>

      {hasActiveFilters && (
        <button type="button" onClick={onReset} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-danger-text bg-danger-bg border border-border hover:opacity-90 cursor-pointer self-start sm:self-auto" title={tCopy('INVOICES.FILTER_RESET_ARIA')} aria-label={tCopy('INVOICES.FILTER_RESET_ARIA')}>
          <RotateCcw size={14} />
        </button>
      )}

      <div className="flex items-center gap-1.5 flex-wrap sm:ml-auto">
        <button type="button" onClick={onExportCsv} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all">
          <Download size={14} aria-hidden="true" /><span>CSV</span>
        </button>
        <button type="button" onClick={onExportExcel} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-success-bg text-success-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:transition-all">
          <FileSpreadsheet size={14} aria-hidden="true" /><span>Excel</span>
        </button>
        <button type="button" onClick={onPrint} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all">
          <Printer size={14} aria-hidden="true" /><span>{tCopy('INVOICES.BTN_PRINT')}</span>
        </button>
        <span className="text-xs text-text-secondary font-medium px-2 py-1 rounded-lg bg-input border border-border">
          {tCopy('INVOICES.FILTER_COUNT', { filtered: filteredCount, total: totalCount })}
        </span>
      </div>
    </div>
  );
}
