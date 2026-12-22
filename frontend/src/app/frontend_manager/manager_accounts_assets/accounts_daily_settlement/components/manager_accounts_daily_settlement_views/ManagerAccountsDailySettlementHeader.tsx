'use client';
// RESPONSIBILITY: Renders daily settlement page header, scope badge, and top-level action buttons (print, sync, export CSV, denomination modal).

import { Coins, Download, Loader2, Printer, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsDailySettlementHeaderProps {
  title: string;
  subtitle: string;
  filteredCount: number;
  dateScopeLabel: string;
  isSyncing: boolean;
  isExporting?: boolean;
  onSyncBalances: () => void;
  onExportCsv: () => void;
  onOpenDenomination: () => void;
}

export function ManagerAccountsDailySettlementHeader({
  title,
  subtitle,
  filteredCount,
  dateScopeLabel,
  isSyncing,
  isExporting = false,
  onSyncBalances,
  onExportCsv,
  onOpenDenomination,
}: ManagerAccountsDailySettlementHeaderProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">{title}</h1>
            <span className="text-xs px-2.5 py-1 rounded-full bg-primary-subtle text-primary-text font-semibold">
              {tUi('shifts_badge', { count: filteredCount })} • {tUi('scope_label')}: {dateScopeLabel}
            </span>
          </div>
          <p className="text-sm text-text-secondary">
            {subtitle} • {tUi('date_label')}: {dateScopeLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card whitespace-nowrap"
            title={tUi('print_report_title')}
          >
            <Printer size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('print_report')}</span>
          </button>

          <button
            type="button"
            onClick={onSyncBalances}
            disabled={isSyncing}
            className="inline-flex min-h-11 min-w-32 items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
            title={tUi('sync_drawer_title')}
          >
            {isSyncing ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{isSyncing ? tUi('syncing') : tUi('sync_balances')}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={isExporting}
            className="inline-flex min-h-11 min-w-28 items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
            title={tUi('export_csv_title')}
          >
            {isExporting ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Download size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{tUi('export_csv')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDenomination}
            className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-success hover:opacity-90 text-on-success text-xs font-bold shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all whitespace-nowrap"
            title={tUi('denomination_handover_title')}
          >
            <Coins size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('denomination_handover_btn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
