'use client';
// RESPONSIBILITY: Modal dialog providing 5 export modes (Excel, PDF, CSV, Print, Download) for Usage Reports.

import React, { useState } from 'react';
import { X, FileSpreadsheet, FileText, Printer, Download } from 'lucide-react';
import { toast } from 'sonner';
import type {
  UsageReportTableRecord,
  UsageReportsOverviewData,
  ExportFormatType,
  SuperadminAnalyticsUsageReportsFilters,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';
import { requestUsageReportExport } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/api/superadmin_analytics_usage_reports.api';
import { DEFAULT_USAGE_REPORTS_FILTERS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/constants/SuperadminAnalyticsUsageReportsConstants';
import {
  exportUsageRecordsAsCsv,
  exportUsageRecordsAsExcel,
  downloadUsageReportJson,
  printUsageReportsRoster,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/utils/SuperadminAnalyticsUsageReportsFormatters';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  records: UsageReportTableRecord[];
  overviewData?: UsageReportsOverviewData;
  filters?: SuperadminAnalyticsUsageReportsFilters;
}

export function SuperadminAnalyticsUsageReportsExportModal({
  isOpen,
  onClose,
  records,
  overviewData,
  filters,
}: Props) {
  const [isExporting, setIsExporting] = useState(false);

  if (!isOpen) return null;

  const syncBackendExport = async (format: ExportFormatType): Promise<void> => {
    setIsExporting(true);
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `usage-export-${Date.now()}`;
      await requestUsageReportExport({
        format,
        filters: filters ?? DEFAULT_USAGE_REPORTS_FILTERS,
        idempotencyKey,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExcelExport = async () => {
    try {
      await syncBackendExport('excel');
      exportUsageRecordsAsExcel(records, `usage_reports_${new Date().toISOString().slice(0, 10)}.xls`);
      toast.success('Excel usage report generated and downloaded', { id: 'export-excel-usage' });
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export Excel report', { id: 'export-excel-usage' });
    }
  };

  const handleCsvExport = async () => {
    try {
      await syncBackendExport('csv');
      exportUsageRecordsAsCsv(records, `usage_reports_${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success('CSV usage report generated and downloaded', { id: 'export-csv-usage' });
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export CSV report', { id: 'export-csv-usage' });
    }
  };

  const handlePrint = async () => {
    try {
      await syncBackendExport('print');
      toast.info('Opening print dialog for usage reports...', { id: 'print-usage' });
      printUsageReportsRoster(records);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to prepare print view', { id: 'print-usage' });
    }
  };

  const handlePdfExport = async () => {
    try {
      await syncBackendExport('pdf');
      toast.info('Preparing formatted PDF document for usage reports...', { id: 'pdf-usage' });
      printUsageReportsRoster(records);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export PDF report', { id: 'pdf-usage' });
    }
  };

  const handleJsonDownload = async () => {
    try {
      await syncBackendExport('download');
      if (overviewData) {
        downloadUsageReportJson(overviewData, `usage_summary_${new Date().toISOString().slice(0, 10)}.json`);
        toast.success('Full usage overview JSON downloaded', { id: 'download-json-usage' });
      } else {
        exportUsageRecordsAsCsv(records, `usage_data_${new Date().toISOString().slice(0, 10)}.csv`);
        toast.success('Usage records dataset downloaded', { id: 'download-csv-usage' });
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to download usage report', { id: 'download-json-usage' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-usage-title"
      data-testid="usage-reports-export-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 rounded-3xl border border-border bg-card text-text-primary shadow-dialog space-y-5 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 id="export-usage-title" className="text-base font-bold text-text-primary tracking-tight">
              Export & Download Usage Reports
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Target dataset: <span className="text-success-text font-semibold">{records.length}</span> monitored libraries & branches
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
            onClick={handleExcelExport}
            data-testid="usage-export-excel-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-success-bg text-success-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">Excel Export</p>
              <p className="text-xs text-text-secondary">Formatted workbook with sheets</p>
            </div>
          </button>

          {/* 2. CSV Export */}
          <button
            type="button"
            onClick={handleCsvExport}
            data-testid="usage-export-csv-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-info-bg text-info-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileText size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">CSV Export</p>
              <p className="text-xs text-text-secondary">Comma-separated raw values</p>
            </div>
          </button>

          {/* 3. PDF Export */}
          <button
            type="button"
            onClick={handlePdfExport}
            data-testid="usage-export-pdf-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer group motion-safe:active:scale-95 shadow-card"
          >
            <div className="p-2.5 rounded-xl bg-danger-bg text-danger-text motion-safe:group-hover:scale-105 motion-safe:transition-transform">
              <FileText size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">PDF Document</p>
              <p className="text-xs text-text-secondary">Executive report view</p>
            </div>
          </button>

          {/* 4. Print */}
          <button
            type="button"
            onClick={handlePrint}
            data-testid="usage-export-print-btn"
            className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-input hover:bg-surface-hover text-left motion-safe:transition-all cursor-pointer group motion-safe:active:scale-95 shadow-card"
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
            onClick={handleJsonDownload}
            data-testid="usage-export-download-btn"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-border bg-primary-subtle hover:bg-surface-hover text-primary-text motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
          >
            <Download size={14} />
            <span>Download Raw Dataset</span>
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
