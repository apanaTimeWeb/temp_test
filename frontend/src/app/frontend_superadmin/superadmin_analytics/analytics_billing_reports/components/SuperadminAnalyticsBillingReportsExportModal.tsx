'use client';
// RESPONSIBILITY: Modal dialog providing 5 export modes (Excel, PDF, CSV, Print, Download) for Billing Reports.

import React, { useState } from 'react';
import { X, FileSpreadsheet, FileText, Printer, Download } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type {
  BillingReportTableRecord,
  BillingReportsOverviewData,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';
import {
  exportBillingRecordsAsCsv,
  exportBillingRecordsAsExcel,
  downloadBillingReportJson,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsFormatters';
import { attachModalFocusTrap } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsFocus';
import { printBillingReportsRoster } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsPrintUtils';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface ExportResult {
  report?: BillingReportsOverviewData;
  message?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  records: BillingReportTableRecord[];
  totalCount?: number;
  currency?: string;
  overviewData?: BillingReportsOverviewData;
  onExportReport?: (format: ExportFormatType) => Promise<ExportResult | BillingReportsOverviewData | void>;
}

export function SuperadminAnalyticsBillingReportsExportModal({
  isOpen,
  onClose,
  records,
  totalCount,
  currency = 'INR',
  overviewData,
  onExportReport,
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_BILLING_REPORTS');
  const locale = useLocale();
  const [isExporting, setIsExporting] = useState(false);
  const dialogRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (!isOpen) return;
    return attachModalFocusTrap(dialogRef.current, onClose, isExporting);
  }, [isOpen, isExporting, onClose]);

  if (!isOpen) return null;

  const effectiveTotal = totalCount ?? overviewData?.totalCount ?? records.length;
  const exportHeaders = [
    t('CSV_COL_INVOICE'), t('CSV_COL_LIBRARY'), t('CSV_COL_BRANCH'), t('CSV_COL_PLAN'),
    t('CSV_COL_CYCLE'), `${t('CSV_COL_AMOUNT')} (${currency})`, t('CSV_COL_STATUS'),
    t('CSV_COL_METHOD'), t('CSV_COL_TX_ID'), t('CSV_COL_INVOICE_DATE'), t('CSV_COL_DUE_DATE'),
  ];
  const printLabels = {
    subtitle: t('PRINT_SUBTITLE'), generated: t('PRINT_GENERATED'), confidential: t('PRINT_CONFIDENTIAL'),
    totalRecords: t('PRINT_TOTAL_RECORDS'), grossBilled: t('PRINT_GROSS_BILLED'), settledPaid: t('PRINT_SETTLED_PAID'),
    overdueInvoices: t('PRINT_OVERDUE_INVOICES'), footerLeft: t('PRINT_FOOTER_LEFT'), footerRight: t('PRINT_FOOTER_RIGHT'),
  };

  const syncBackendExport = async (format: ExportFormatType): Promise<{ report?: BillingReportsOverviewData; message?: string }> => {
    if (!onExportReport) return { report: overviewData };
    setIsExporting(true);
    try {
      const res = await onExportReport(format);
      if (res && typeof res === 'object' && 'report' in res) {
        return { report: res.report ?? overviewData, message: 'message' in res ? res.message : undefined };
      }
      return { report: (res as BillingReportsOverviewData | undefined) ?? overviewData };
    } finally {
      setIsExporting(false);
    }
  };

  const handleExcelExport = async () => {
    try {
      const { report: exported, message } = await syncBackendExport('excel');
      const targetRecords = exported?.items ?? records;
      exportBillingRecordsAsExcel(targetRecords, `billing_reports_${new Date().toISOString().slice(0, 10)}.xls`, exported?.currency ?? currency, locale, exportHeaders);
      toast.success(message && message.includes('capped at') ? message : t('TOAST_EXCEL_OK'), { id: 'export-excel-billing' });
      onClose();
    } catch {
      toast.error(t('TOAST_EXCEL_ERR'), { id: 'export-excel-billing' });
    }
  };

  const handleCsvExport = async () => {
    try {
      const { report: exported, message } = await syncBackendExport('csv');
      const targetRecords = exported?.items ?? records;
      exportBillingRecordsAsCsv(targetRecords, `billing_reports_${new Date().toISOString().slice(0, 10)}.csv`, exported?.currency ?? currency, exportHeaders);
      toast.success(message && message.includes('capped at') ? message : t('TOAST_CSV_OK'), { id: 'export-csv-billing' });
      onClose();
    } catch {
      toast.error(t('TOAST_CSV_ERR'), { id: 'export-csv-billing' });
    }
  };

  const handlePrint = async () => {
    try {
      const { report: exported } = await syncBackendExport('print');
      const targetRecords = exported?.items ?? records;
      toast.info(t('TOAST_PRINT_INFO'), { id: 'print-billing' });
      printBillingReportsRoster(targetRecords, t('TITLE'), exported?.currency ?? currency, locale, printLabels);
      onClose();
    } catch {
      toast.error(t('TOAST_PRINT_ERR'), { id: 'print-billing' });
    }
  };

  const handlePdfExport = async () => {
    try {
      const { report: exported } = await syncBackendExport('pdf');
      const targetRecords = exported?.items ?? records;
      toast.info(t('TOAST_PDF_INFO'), { id: 'pdf-billing' });
      printBillingReportsRoster(targetRecords, t('TITLE'), exported?.currency ?? currency, locale, printLabels);
      onClose();
    } catch {
      toast.error(t('TOAST_PDF_ERR'), { id: 'pdf-billing' });
    }
  };

  const handleJsonDownload = async () => {
    try {
      const { report: exported, message } = await syncBackendExport('download');
      const targetOverview = exported ?? overviewData;
      const targetRecords = targetOverview?.items ?? records;
      if (targetOverview) {
        downloadBillingReportJson(targetOverview, `billing_summary_${new Date().toISOString().slice(0, 10)}.json`);
        toast.success(message && message.includes('capped at') ? message : t('TOAST_JSON_OK'), { id: 'download-json-billing' });
      } else {
        exportBillingRecordsAsCsv(targetRecords, `billing_data_${new Date().toISOString().slice(0, 10)}.csv`, currency, exportHeaders);
        toast.success(t('TOAST_CSV_DATA_OK'), { id: 'download-csv-billing' });
      }
      onClose();
    } catch {
      toast.error(t('TOAST_DOWNLOAD_ERR'), { id: 'download-json-billing' });
    }
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-billing-title"
      data-testid="billing-reports-export-modal"
      onClick={(e) => { if (e.target === e.currentTarget && !isExporting) onClose(); }}
    >
      <div ref={dialogRef} className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 rounded-3xl border border-border bg-overlay text-text-primary shadow-dialog space-y-5 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 id="export-billing-title" className="text-base font-bold text-text-primary tracking-tight">
              {t('EXPORT_TITLE')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5 tabular-nums">
              {t('EXPORT_TARGET', { count: effectiveTotal })}
            </p>
            {effectiveTotal > 100 && (
              <p className="text-xs text-warning-text mt-1" data-testid="billing-export-cap-notice">
                {t('EXPORT_CAP_NOTICE', { cap: 100, total: effectiveTotal })}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors"
            aria-label={t('EXPORT_CLOSE_ARIA')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 1. Excel Export */}
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExcelExport}
            data-testid="billing-export-excel-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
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
            disabled={isExporting}
            onClick={handleCsvExport}
            data-testid="billing-export-csv-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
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
            disabled={isExporting}
            onClick={handlePdfExport}
            data-testid="billing-export-pdf-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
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
            disabled={isExporting}
            onClick={handlePrint}
            data-testid="billing-export-print-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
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
        <div className="border-t border-border pt-4 flex items-center justify-between">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleJsonDownload}
            data-testid="billing-export-download-btn"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-border bg-primary-subtle hover:bg-surface-hover text-primary-text motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-card motion-safe:active:scale-95"
          >
            <Download size={14} aria-hidden="true" />
            <span>{t('EXPORT_DOWNLOAD')}</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-input hover:bg-surface-hover text-text-primary border border-border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all"
          >
            {t('EXPORT_CANCEL')}
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
