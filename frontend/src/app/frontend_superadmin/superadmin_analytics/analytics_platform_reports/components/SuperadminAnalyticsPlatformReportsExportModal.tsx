'use client';
// RESPONSIBILITY: Modal dialog providing 5 export modes (Excel, PDF, CSV, Print, Download) for Platform Reports.

import React, { useEffect, useRef, useState } from 'react';
import { X, FileSpreadsheet, FileText, Printer, Download } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type {
  PlatformReportTableRecord,
  PlatformReportsOverviewData,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';
import type { PlatformExportResult } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/hooks/useSuperadminAnalyticsPlatformReports';
import {
  exportPlatformRecordsAsCsv,
  exportPlatformRecordsAsExcel,
  downloadPlatformReportJson,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsFormatters';
import {
  printPlatformReportsRoster,
  type PlatformPrintLabels,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsPrintUtils';
import { attachModalFocusTrap } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsFocus';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  records: PlatformReportTableRecord[];
  totalCount?: number;
  overviewData?: PlatformReportsOverviewData;
  onExportReport?: (format: ExportFormatType) => Promise<PlatformExportResult | PlatformReportsOverviewData | void>;
}

const EXPORT_ROW_CAP = 100;

export function SuperadminAnalyticsPlatformReportsExportModal({
  isOpen,
  onClose,
  records,
  totalCount,
  overviewData,
  onExportReport,
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_PLATFORM_REPORTS');
  const locale = useLocale();
  const [isExporting, setIsExporting] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const effectiveTotal = totalCount ?? overviewData?.totalCount ?? records.length;

  useEffect(() => {
    if (!isOpen) return;
    return attachModalFocusTrap(dialogRef.current, onClose, isExporting);
  }, [isOpen, isExporting, onClose]);

  if (!isOpen) return null;

  const exportHeaders = [
    t('COL_CODE'), t('COL_LIBRARY'), t('COL_BRANCHES'), t('CSV_COL_CITY'), t('CSV_COL_STATE'),
    t('CSV_COL_ADMIN_NAME'), t('CSV_COL_ADMIN_EMAIL'), t('COL_PLAN'), t('COL_STATUS'),
    t('COL_PAYMENT'), t('COL_ONBOARDED'),
  ];

  const printLabels: PlatformPrintLabels = {
    title: t('PRINT_TITLE'),
    subtitle: t('PRINT_SUBTITLE'),
    generated: t('PRINT_GENERATED'),
    confidential: t('PRINT_CONFIDENTIAL'),
    totalTenants: t('PRINT_TOTAL_TENANTS'),
    activeLibraries: t('PRINT_ACTIVE_LIBRARIES'),
    totalBranches: t('KPI_TOTAL_BRANCHES'),
    uniqueCities: t('PRINT_UNIQUE_CITIES'),
    footerLeft: t('PRINT_FOOTER_LEFT'),
    footerRight: t('PRINT_FOOTER_RIGHT'),
    columns: [
      t('COL_CODE'), t('COL_LIBRARY'), t('COL_BRANCHES'), t('CSV_COL_CITY'),
      t('CSV_COL_STATE'), t('CSV_COL_ADMIN_NAME'), t('COL_PLAN'), t('COL_STATUS'),
    ],
    statusLabels: {
      ACTIVE: t('STATUS_LABEL_ACTIVE'),
      SUSPENDED: t('STATUS_LABEL_SUSPENDED'),
      INACTIVE: t('STATUS_LABEL_INACTIVE'),
      CHURNED: t('STATUS_LABEL_CHURNED'),
    },
  };

  const syncBackendExport = async (format: ExportFormatType): Promise<{ report?: PlatformReportsOverviewData; message?: string }> => {
    if (!onExportReport) return { report: overviewData };
    setIsExporting(true);
    try {
      const exported = await onExportReport(format);
      if (exported && 'kpis' in exported) return { report: exported };
      if (exported && ('report' in exported || 'message' in exported)) return exported;
      return { report: overviewData };
    } finally {
      setIsExporting(false);
    }
  };

  const notifyIfCapped = (message: string | undefined, toastId: string) => {
    if (message && message.includes('capped at')) {
      toast.warning(message, { id: `${toastId}-cap` });
    }
  };

  const handleExcelExport = async () => {
    try {
      const { report, message } = await syncBackendExport('excel');
      exportPlatformRecordsAsExcel(report?.items ?? records, `platform_reports_${new Date().toISOString().slice(0, 10)}.xls`, exportHeaders);
      toast.success(t('TOAST_EXCEL_OK'), { id: 'export-excel-platform' });
      notifyIfCapped(message, 'export-excel-platform');
      onClose();
    } catch {
      toast.error(t('TOAST_EXCEL_ERR'), { id: 'export-excel-platform' });
    }
  };

  const handleCsvExport = async () => {
    try {
      const { report, message } = await syncBackendExport('csv');
      exportPlatformRecordsAsCsv(report?.items ?? records, `platform_reports_${new Date().toISOString().slice(0, 10)}.csv`, exportHeaders);
      toast.success(t('TOAST_CSV_OK'), { id: 'export-csv-platform' });
      notifyIfCapped(message, 'export-csv-platform');
      onClose();
    } catch {
      toast.error(t('TOAST_CSV_ERR'), { id: 'export-csv-platform' });
    }
  };

  const handlePrint = async () => {
    try {
      const { report, message } = await syncBackendExport('print');
      toast.info(t('TOAST_PRINT_INFO'), { id: 'print-platform' });
      notifyIfCapped(message, 'print-platform');
      printPlatformReportsRoster(report?.items ?? records, t('PRINT_TITLE'), locale, printLabels);
      onClose();
    } catch {
      toast.error(t('TOAST_PRINT_ERR'), { id: 'print-platform' });
    }
  };

  const handlePdfExport = async () => {
    try {
      const { report, message } = await syncBackendExport('pdf');
      toast.info(t('TOAST_PDF_INFO'), { id: 'pdf-platform' });
      notifyIfCapped(message, 'pdf-platform');
      printPlatformReportsRoster(report?.items ?? records, t('PRINT_TITLE'), locale, printLabels);
      onClose();
    } catch {
      toast.error(t('TOAST_PDF_ERR'), { id: 'pdf-platform' });
    }
  };

  const handleJsonDownload = async () => {
    try {
      const { report, message } = await syncBackendExport('download');
      const targetOverview = report ?? overviewData;
      if (targetOverview) {
        downloadPlatformReportJson(targetOverview, `platform_summary_${new Date().toISOString().slice(0, 10)}.json`);
        toast.success(t('TOAST_JSON_OK'), { id: 'download-json-platform' });
      } else {
        exportPlatformRecordsAsCsv(records, `platform_data_${new Date().toISOString().slice(0, 10)}.csv`, exportHeaders);
        toast.success(t('TOAST_CSV_DATA_OK'), { id: 'download-csv-platform' });
      }
      notifyIfCapped(message, 'download-json-platform');
      onClose();
    } catch {
      toast.error(t('TOAST_DOWNLOAD_ERR'), { id: 'download-json-platform' });
    }
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-platform-title"
      data-testid="platform-reports-export-modal"
      onClick={() => { if (!isExporting) onClose(); }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 rounded-3xl border border-border bg-overlay text-text-primary shadow-dialog space-y-5 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 id="export-platform-title" className="text-base font-bold text-text-primary tracking-tight">
              {t('EXPORT_TITLE')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5 tabular-nums">
              {t('EXPORT_TARGET', { count: effectiveTotal })}
            </p>
            {effectiveTotal > EXPORT_ROW_CAP && (
              <p className="text-xs text-warning-text mt-1 font-medium" role="status">
                {t('EXPORT_CAP_NOTICE', { cap: EXPORT_ROW_CAP, total: effectiveTotal })}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors"
            aria-label={t('EXPORT_CLOSE_ARIA')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExcelExport}
            data-testid="platform-export-excel-btn"
            className="flex items-center gap-3 min-h-[44px] p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-success-bg text-success-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileSpreadsheet size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">{t('EXPORT_EXCEL')}</p>
              <p className="text-xs text-text-secondary">{t('EXPORT_EXCEL_SUB')}</p>
            </div>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleCsvExport}
            data-testid="platform-export-csv-btn"
            className="flex items-center gap-3 min-h-[44px] p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-info-bg text-info-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileText size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">{t('EXPORT_CSV')}</p>
              <p className="text-xs text-text-secondary">{t('EXPORT_CSV_SUB')}</p>
            </div>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handlePdfExport}
            data-testid="platform-export-pdf-btn"
            className="flex items-center gap-3 min-h-[44px] p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-danger-bg text-danger-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileText size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">{t('EXPORT_PDF')}</p>
              <p className="text-xs text-text-secondary">{t('EXPORT_PDF_SUB')}</p>
            </div>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handlePrint}
            data-testid="platform-export-print-btn"
            className="flex items-center gap-3 min-h-[44px] p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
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

        <div className="border-t border-border pt-4 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleJsonDownload}
            data-testid="platform-export-download-btn"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border border-border bg-primary-subtle hover:bg-surface-hover text-primary-text motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-card motion-safe:active:scale-95"
          >
            <Download size={14} aria-hidden="true" />
            <span>{t('EXPORT_DOWNLOAD')}</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold bg-input hover:bg-surface-hover text-text-primary border border-border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all"
          >
            {t('EXPORT_CANCEL')}
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
