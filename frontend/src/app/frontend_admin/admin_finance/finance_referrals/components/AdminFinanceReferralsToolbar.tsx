'use client';
// RESPONSIBILITY: Search, reset, export, and print toolbar for finance_referrals.

import { Download, FileSpreadsheet, Printer, RotateCcw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminFinanceReferralsToolbarProps {
  search: string;
  hasActiveFilters: boolean;
  onSearchChange: (nextSearch: string) => void;
  onReset: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
}

export function AdminFinanceReferralsToolbar({
  search,
  hasActiveFilters,
  onSearchChange,
  onReset,
  onExportCsv,
  onExportExcel,
  onPrint,
}: AdminFinanceReferralsToolbarProps) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input id="adm-finance-referrals-toolbar-search" name="adm-finance-referrals-toolbar-search"
            maxLength={100}
            type="text"
            placeholder={t('SEARCH_PLACEHOLDER')}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-11 w-full rounded-md border border-border-input bg-input ps-9 pe-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{t('RESET')}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card cursor-pointer"
          title={t('EXPORT_CSV')}
        >
          <Download size={14} className="text-primary-text" aria-hidden="true" />
          <span>{t('EXPORT_CSV')}</span>
        </button>
        <button
          type="button"
          onClick={onExportExcel}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card cursor-pointer"
          title={t('EXPORT_EXCEL')}
        >
          <FileSpreadsheet size={14} className="text-success-text" aria-hidden="true" />
          <span>{t('EXPORT_EXCEL')}</span>
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card cursor-pointer"
          title={t('PRINT')}
        >
          <Printer size={14} className="text-info-text" aria-hidden="true" />
          <span>{t('PRINT')}</span>
        </button>
      </div>
    </div>
  );
}

export default AdminFinanceReferralsToolbar;
