'use client';
// RESPONSIBILITY: Modal dialog providing 5 export modes (Excel, PDF, CSV, Print, Download) for Platform Reports.

import React, { useState } from 'react';
import { X, FileSpreadsheet, FileText, Printer, Download } from 'lucide-react';
import { toast } from 'sonner';
import type {
  PlatformReportTableRecord,
  PlatformReportsOverviewData,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';
import {
  exportPlatformRecordsAsCsv,
  exportPlatformRecordsAsExcel,
  downloadPlatformReportJson,
  printPlatformReportsRoster,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsFormatters';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  records: PlatformReportTableRecord[];
  overviewData?: PlatformReportsOverviewData;
  onExportReport?: (format: ExportFormatType) => Promise<PlatformReportsOverviewData | void>;
}

export function SuperadminAnalyticsPlatformReportsExportModal({
  isOpen,
  onClose,
  records,
  overviewData,
  onExportReport,
}: Props) {
  const [isExporting, setIsExporting] = useState(false);

  if (!isOpen) return null;

  const syncBackendExport = async (format: ExportFormatType): Promise<PlatformReportsOverviewData | undefined> => {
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
      exportPlatformRecordsAsExcel(targetRecords, `platform_reports_${new Date().toISOString().slice(0, 10)}.xls`);
      toast.success('Excel platform report generated and downloaded', { id: 'export-excel-platform' });
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export Excel report', { id: 'export-excel-platform' });
    }
  };

  const handleCsvExport = async () => {
    try {
      const exported = await syncBackendExport('csv');
      const targetRecords = exported?.items ?? records;
      exportPlatformRecordsAsCsv(targetRecords, `platform_reports_${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success('CSV platform report generated and downloaded', { id: 'export-csv-platform' });
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export CSV report', { id: 'export-csv-platform' });
    }
  };

  const handlePrint = async () => {
    try {
      const exported = await syncBackendExport('print');
      const targetRecords = exported?.items ?? records;
      toast.info('Opening print dialog for platform reports...', { id: 'print-platform' });
      printPlatformReportsRoster(targetRecords);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to prepare print view', { id: 'print-platform' });
    }
  };

  const handlePdfExport = async () => {
    try {
      const exported = await syncBackendExport('pdf');
      const targetRecords = exported?.items ?? records;
      toast.info('Preparing formatted PDF document...', { id: 'pdf-platform' });
      printPlatformReportsRoster(targetRecords);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export PDF report', { id: 'pdf-platform' });
    }
  };

  const handleJsonDownload = async () => {
    try {
      const exported = await syncBackendExport('download');
      const targetOverview = exported ?? overviewData;
      const targetRecords = targetOverview?.items ?? records;
      if (targetOverview) {
        downloadPlatformReportJson(targetOverview, `platform_summary_${new Date().toISOString().slice(0, 10)}.json`);
        toast.success('Full platform overview dataset downloaded', { id: 'download-json-platform' });
      } else {
        exportPlatformRecordsAsCsv(targetRecords, `platform_data_${new Date().toISOString().slice(0, 10)}.csv`);
        toast.success('Platform records dataset downloaded', { id: 'download-csv-platform' });
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to download report dataset', { id: 'download-json-platform' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-platform-title"
      data-testid="platform-reports-export-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 rounded-3xl border border-border bg-card text-text-primary shadow-dialog space-y-5 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 id="export-platform-title" className="text-base font-bold text-text-primary tracking-tight">
              Export & Download Platform Reports
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Target dataset: <span className="text-info-text font-semibold">{records.length}</span> filtered library accounts
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
            aria-label="Close export modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 1. Excel Export */}
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExcelExport}
            data-testid="platform-export-excel-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-success-bg text-success-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">Excel Export</p>
              <p className="text-xs text-text-secondary">Formatted .xlsx/.xls workbook</p>
            </div>
          </button>

          {/* 2. CSV Export */}
          <button
            type="button"
            disabled={isExporting}
            onClick={handleCsvExport}
            data-testid="platform-export-csv-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-info-bg text-info-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileText size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">CSV Export</p>
              <p className="text-xs text-text-secondary">Standard delimiter raw data</p>
            </div>
          </button>

          {/* 3. PDF Export */}
          <button
            type="button"
            disabled={isExporting}
            onClick={handlePdfExport}
            data-testid="platform-export-pdf-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-danger-bg text-danger-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileText size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">PDF Document</p>
              <p className="text-xs text-text-secondary">Formatted report layout</p>
            </div>
          </button>

          {/* 4. Print */}
          <button
            type="button"
            disabled={isExporting}
            onClick={handlePrint}
            data-testid="platform-export-print-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-warning-bg text-warning-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <Printer size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">Print View</p>
              <p className="text-xs text-text-secondary">Direct printer output</p>
            </div>
          </button>
        </div>

        {/* 5. Download Raw JSON */}
        <div className="border-t border-border pt-4 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleJsonDownload}
            data-testid="platform-export-download-btn"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-border bg-primary-subtle hover:bg-surface-hover text-primary-text motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-card motion-safe:active:scale-95"
          >
            <Download size={14} />
            <span>Download Full JSON Summary</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-input hover:bg-surface-hover text-text-primary border border-border cursor-pointer motion-safe:transition-all"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
