'use client';
// RESPONSIBILITY: Page header with print, client CSV, server CSV export, and bulk WhatsApp queue trigger.

import { Download, FileSpreadsheet, Loader2, MessageSquare, Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceAbsenteeHeaderProps {
  title: string;
  subtitle: string;
  filteredCount: number;
  isExportingServerCsv?: boolean;
  onPrint: () => void;
  onExportCsv: () => void;
  onExportServerCsv: () => void;
  onOpenBulkWhatsApp: () => void;
}

export function ManagerAttendanceAbsenteeHeader({
  title,
  subtitle,
  filteredCount,
  isExportingServerCsv = false,
  onPrint,
  onExportCsv,
  onExportServerCsv,
  onOpenBulkWhatsApp,
}: ManagerAttendanceAbsenteeHeaderProps) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">{title}</h1>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary-text font-bold border border-border">
            {tUi('students_count_badge', { count: filteredCount })}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-text-secondary mt-1">{subtitle}</p>
      </div>

      <div className="flex items-center flex-wrap gap-2">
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
          onClick={onExportCsv}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          title={tUi('export_csv_title')}
        >
          <Download size={16} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('export_csv')}</span>
        </button>

        <button
          type="button"
          disabled={isExportingServerCsv}
          onClick={onExportServerCsv}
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
          onClick={onOpenBulkWhatsApp}
          className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-card motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          title={tUi('bulk_whatsapp_title')}
        >
          <MessageSquare size={16} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('bulk_whatsapp_btn', { count: filteredCount })}</span>
        </button>
      </div>
    </div>
  );
}
