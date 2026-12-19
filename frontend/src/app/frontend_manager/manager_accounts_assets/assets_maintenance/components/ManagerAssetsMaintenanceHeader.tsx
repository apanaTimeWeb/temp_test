'use client';
// RESPONSIBILITY: Page header bar with print, refresh, local CSV, server CSV, and log-request triggers.
import '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceStyles.css';
import { Download, FileSpreadsheet, Loader2, Plus, Printer, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  isRefreshing: boolean;
  isExportingCsv: boolean;
  onPrint: () => void;
  onRefresh: () => void;
  onExportCsv: () => void;
  onExportServerCsv: () => void;
  onOpenAdd: () => void;
}

export function ManagerAssetsMaintenanceHeader({
  isRefreshing, isExportingCsv, onPrint, onRefresh, onExportCsv, onExportServerCsv, onOpenAdd,
}: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">{tUi('asset_maintenance')}</h1>
        <p className="text-xs sm:text-sm text-text-secondary mt-1">{tUi('maintenance_subtitle')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onPrint} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
          <Printer size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('print_report')}</span>
        </button>
        <button type="button" disabled={isRefreshing} onClick={onRefresh} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shadow-card disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
          {isRefreshing ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />}
          <span>{tUi('refresh_report')}</span>
        </button>
        <button type="button" onClick={onExportCsv} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
          <Download size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('export_csv')}</span>
        </button>
        <button type="button" disabled={isExportingCsv} onClick={onExportServerCsv} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface-highlight text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer shadow-card disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
          {isExportingCsv ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <FileSpreadsheet size={18} strokeWidth={2} aria-hidden="true" />}
          <span>{isExportingCsv ? tUi('exporting_server_csv') : tUi('export_server_csv')}</span>
        </button>
        <button type="button" onClick={onOpenAdd} className="mm-btn-glow-indigo inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border hover:opacity-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('log_maintenance_request')}</span>
        </button>
      </div>
    </div>
  );
}
