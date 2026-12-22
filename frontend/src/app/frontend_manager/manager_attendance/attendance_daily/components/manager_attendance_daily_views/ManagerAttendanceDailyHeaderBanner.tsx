'use client';
// RESPONSIBILITY: Page header banner with sync, client CSV, server CSV export, and print actions.

import { Download, FileSpreadsheet, Loader2, Printer, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceDailyHeaderBannerProps {
  title: string;
  subtitle: string;
  isSyncing: boolean;
  isExportingServerCsv?: boolean;
  onSync: () => void;
  onExportCsv: () => void;
  onExportServerCsv: () => void;
  onPrint: () => void;
}

export function ManagerAttendanceDailyHeaderBanner({
  title,
  subtitle,
  isSyncing,
  isExportingServerCsv = false,
  onSync,
  onExportCsv,
  onExportServerCsv,
  onPrint,
}: ManagerAttendanceDailyHeaderBannerProps) {
  const tUi = useTranslations('manager.manager_attendance.ui');

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">
              {title}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
              <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
              {tUi('live_desk_badge')}
            </span>
          </div>
          <p className="text-sm text-text-secondary mt-1">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <button
            type="button"
            onClick={onSync}
            disabled={isSyncing}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:border-primary hover:bg-surface-hover motion-safe:transition-colors shadow-card disabled:opacity-60 cursor-pointer flex-1 sm:flex-initial"
            title={tUi('sync_btn_title')}
          >
            {isSyncing ? (
              <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw size={16} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
            )}
            <span>{isSyncing ? tUi('syncing') : tUi('sync_btn')}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-primary text-text-secondary hover:text-text-primary border border-border shadow-card cursor-pointer motion-safe:transition-colors flex-1 sm:flex-initial"
            title={tUi('export_csv_title')}
          >
            <Download size={16} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('export_csv')}</span>
          </button>

          <button
            type="button"
            disabled={isExportingServerCsv}
            onClick={onExportServerCsv}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-primary text-text-secondary hover:text-text-primary border border-border shadow-card disabled:opacity-50 cursor-pointer motion-safe:transition-colors flex-1 sm:flex-initial"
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
            onClick={onPrint}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-primary text-text-secondary hover:text-text-primary border border-border shadow-card cursor-pointer motion-safe:transition-colors flex-1 sm:flex-initial"
            title={tUi('print_btn_title')}
          >
            <Printer size={16} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('print_btn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
