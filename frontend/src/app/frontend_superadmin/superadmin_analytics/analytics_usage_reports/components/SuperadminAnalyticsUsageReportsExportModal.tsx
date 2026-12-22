'use client';
// RESPONSIBILITY: Modal dialog providing 5 export modes (Excel, PDF, CSV, Print, Download) for Usage Reports.

import React, { useEffect, useRef, useState } from 'react';
import { X, FileSpreadsheet, FileText, Printer, Download } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type {
  UsageReportTableRecord,
  UsageReportsOverviewData,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';
import {
  exportUsageRecordsAsCsv,
  exportUsageRecordsAsExcel,
  downloadUsageReportJson,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/utils/SuperadminAnalyticsUsageReportsFormatters';
import { printUsageReportsRoster } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/utils/SuperadminAnalyticsUsageReportsPrintUtils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  records: UsageReportTableRecord[];
  overviewData?: UsageReportsOverviewData;
  onExportReport?: (format: ExportFormatType) => Promise<UsageReportsOverviewData | void>;
}

export function SuperadminAnalyticsUsageReportsExportModal({
  isOpen,
  onClose,
  records,
  overviewData,
  onExportReport,
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_USAGE_REPORTS');
  const locale = useLocale();
  const [isExporting, setIsExporting] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isExporting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, isExporting, onClose]);

  if (!isOpen) return null;

  const syncBackendExport = async (format: ExportFormatType): Promise<UsageReportsOverviewData | undefined> => {
    if (!onExportReport) return overviewData;
    setIsExporting(true);
    try {
      const exported = await onExportReport(format);
      return exported ?? overviewData;
    } finally {
      setIsExporting(false);
    }
  };

  const handleExcelExport = async () => {
    try {
      const exported = await syncBackendExport('excel');
      const targetRecords = exported?.items ?? records;
      exportUsageRecordsAsExcel(targetRecords, `usage_reports_${new Date().toISOString().slice(0, 10)}.xls`);
      toast.success(t('TOAST_EXCEL_OK'), { id: 'export-excel-usage' });
      onClose();
    } catch {
      toast.error(t('TOAST_EXCEL_ERR'), { id: 'export-excel-usage' });
    }
  };

  const handleCsvExport = async () => {
    try {
      const exported = await syncBackendExport('csv');
      const targetRecords = exported?.items ?? records;
      exportUsageRecordsAsCsv(targetRecords, `usage_reports_${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success(t('TOAST_CSV_OK'), { id: 'export-csv-usage' });
      onClose();
    } catch {
      toast.error(t('TOAST_CSV_ERR'), { id: 'export-csv-usage' });
    }
  };

  const handlePrint = async () => {
    try {
      const exported = await syncBackendExport('print');
      const targetRecords = exported?.items ?? records;
      toast.info(t('TOAST_PRINT_INFO'), { id: 'print-usage' });
      printUsageReportsRoster(targetRecords, undefined, locale);
      onClose();
    } catch {
      toast.error(t('TOAST_PRINT_ERR'), { id: 'print-usage' });
    }
  };

  const handlePdfExport = async () => {
    try {
      const exported = await syncBackendExport('pdf');
      const targetRecords = exported?.items ?? records;
      toast.info(t('TOAST_PDF_INFO'), { id: 'pdf-usage' });
      printUsageReportsRoster(targetRecords, undefined, locale);
      onClose();
    } catch {
      toast.error(t('TOAST_PDF_ERR'), { id: 'pdf-usage' });
    }
  };

  const handleJsonDownload = async () => {
    try {
      const exported = await syncBackendExport('download');
      const targetOverview = exported ?? overviewData;
      const targetRecords = targetOverview?.items ?? records;
      if (targetOverview) {
        downloadUsageReportJson(targetOverview, `usage_summary_${new Date().toISOString().slice(0, 10)}.json`);
        toast.success(t('TOAST_JSON_OK'), { id: 'download-json-usage' });
      } else {
        exportUsageRecordsAsCsv(targetRecords, `usage_data_${new Date().toISOString().slice(0, 10)}.csv`);
        toast.success(t('TOAST_CSV_DATA_OK'), { id: 'download-csv-usage' });
      }
      onClose();
    } catch {
      toast.error(t('TOAST_DOWNLOAD_ERR'), { id: 'download-json-usage' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-usage-title"
      data-testid="usage-reports-export-modal"
      onClick={() => {
        if (!isExporting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 rounded-3xl border border-border bg-overlay text-text-primary shadow-dialog space-y-5 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 id="export-usage-title" className="text-base font-bold text-text-primary tracking-tight">
              {t('EXPORT_TITLE')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5 tabular-nums">
              {t('EXPORT_TARGET', { count: records.length })}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            disabled={isExporting}
            onClick={() => {
              if (!isExporting) onClose();
            }}
            className="p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label={t('EXPORT_CLOSE_ARIA')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 1. Excel Export */}
          <button
            type="button"
            onClick={handleExcelExport}
            disabled={isExporting}
            data-testid="usage-export-excel-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer group motion-safe:active:scale-95 shadow-card disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="p-2.5 rounded-xl bg-success-bg text-success-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileSpreadsheet size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">{t('EXPORT_EXCEL')}</p>
              <p className="text-xs text-text-secondary">{t('EXPORT_EXCEL_SUB')}</p>
            </div>
          </button>

          {/* 2. CSV Export */}
          <button
            type="button"
            onClick={handleCsvExport}
            disabled={isExporting}
            data-testid="usage-export-csv-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer group motion-safe:active:scale-95 shadow-card disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="p-2.5 rounded-xl bg-info-bg text-info-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileText size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">{t('EXPORT_CSV')}</p>
              <p className="text-xs text-text-secondary">{t('EXPORT_CSV_SUB')}</p>
            </div>
          </button>

          {/* 3. PDF Export */}
          <button
            type="button"
            onClick={handlePdfExport}
            disabled={isExporting}
            data-testid="usage-export-pdf-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer group motion-safe:active:scale-95 shadow-card disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="p-2.5 rounded-xl bg-danger-bg text-danger-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileText size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">{t('EXPORT_PDF')}</p>
              <p className="text-xs text-text-secondary">{t('EXPORT_PDF_SUB')}</p>
            </div>
          </button>

          {/* 4. Print */}
          <button
            type="button"
            onClick={handlePrint}
            disabled={isExporting}
            data-testid="usage-export-print-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer group motion-safe:active:scale-95 shadow-card disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="p-2.5 rounded-xl bg-warning-bg text-warning-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <Printer size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">{t('EXPORT_PRINT_LABEL')}</p>
              <p className="text-xs text-text-secondary">{t('EXPORT_PRINT_SUB')}</p>
            </div>
          </button>
        </div>

        {/* 5. Download Raw JSON */}
        <div className="border-t border-border pt-4 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleJsonDownload}
            disabled={isExporting}
            data-testid="usage-export-download-btn"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-border bg-primary-subtle hover:bg-surface-hover text-primary-text motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download size={14} aria-hidden="true" />
            <span>{t('EXPORT_DOWNLOAD')}</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => {
              if (!isExporting) onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-input hover:bg-surface-hover text-text-primary border border-border cursor-pointer motion-safe:transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t('EXPORT_CANCEL')}
          </button>
        </div>
      </div>
    </div>
  );
}
