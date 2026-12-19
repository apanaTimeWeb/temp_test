'use client';
// RESPONSIBILITY: Page header with print, client CSV, server CSV export, and add-asset trigger.

import '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_styles/ManagerAssetsRegisterStyles.css';
import { Download, FileSpreadsheet, Loader2, Plus, Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAssetsRegisterHeaderProps {
  onPrint: () => void;
  onExportClientCsv: () => void;
  onExportServerCsv: () => void;
  onOpenAddModal: () => void;
  isExportingServerCsv: boolean;
}

export function ManagerAssetsRegisterHeader({
  onPrint,
  onExportClientCsv,
  onExportServerCsv,
  onOpenAddModal,
  isExportingServerCsv,
}: ManagerAssetsRegisterHeaderProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
          {tUi('page_title')}
        </h1>
        <p className="text-xs sm:text-sm text-text-secondary mt-1">{tUi('page_subtitle')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          title={tUi('print_report_title')}
        >
          <Printer size={16} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('print_report')}</span>
        </button>

        <button
          type="button"
          onClick={onExportClientCsv}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          title={tUi('export_csv_title')}
        >
          <Download size={16} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('export_csv')}</span>
        </button>

        <button
          type="button"
          onClick={onExportServerCsv}
          disabled={isExportingServerCsv}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-card disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          title={tUi('server_csv_title')}
        >
          {isExportingServerCsv ? (
            <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <FileSpreadsheet size={16} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{tUi('server_csv')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="mar-btn-glow-indigo inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border hover:opacity-95 motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('add_asset')}</span>
        </button>
      </div>
    </div>
  );
}
