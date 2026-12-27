'use client';

import { Download, FileSpreadsheet, Layers, LayoutGrid, List, Printer, Armchair, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminSeatsMatrixHeaderProps {
  activeBranchFilter: string;
  viewMode: 'grid' | 'table';
  onSetViewMode: (mode: 'grid' | 'table') => void;
  onOpenBulkGenerate: () => void;
  onOpenBulkDelete: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrintRoster: () => void;
}

export function AdminSeatsMatrixHeader({
  activeBranchFilter,
  viewMode,
  onSetViewMode,
  onOpenBulkGenerate,
  onOpenBulkDelete,
  onExportCsv,
  onExportExcel,
  onPrintRoster,
}: AdminSeatsMatrixHeaderProps) {
  const t = useTranslations('ADMIN_SEAT_MATRIX');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0])
      ? t(key as Parameters<typeof t>[0], values)
      : fallback;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 md:p-6 shadow-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary flex items-center gap-2.5">
            <Armchair size={24} className="text-primary-text" aria-hidden="true" />
            {activeBranchFilter === 'All Branches'
              ? tOr('headerTitleAll', 'Library Management · Seat Matrix')
              : tOr('headerTitleBranch', `${activeBranchFilter} · Floor Plan & Seat Matrix`, { branch: activeBranchFilter })}
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary">
            {tOr('headerSubtitle', 'Visual desk layout, 4-shift real-time occupancy (Morning, Afternoon, Evening, Night), and student allocations')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-border bg-surface-highlight p-1">
            <button
              type="button"
              data-testid="admin_seat_matrix-view-grid"
              aria-pressed={viewMode === 'grid'}
              onClick={() => onSetViewMode('grid')}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
                viewMode === 'grid' ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <LayoutGrid size={14} aria-hidden="true" />
              <span>{tOr('viewFloorPlan', 'Floor Plan')}</span>
            </button>
            <button
              type="button"
              data-testid="admin_seat_matrix-view-table"
              aria-pressed={viewMode === 'table'}
              onClick={() => onSetViewMode('table')}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
                viewMode === 'table' ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <List size={14} aria-hidden="true" />
              <span>{tOr('viewTable', 'Table View')}</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="admin_seat_matrix-bulk-generate-btn"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
            onClick={onOpenBulkGenerate}
            title={tOr('bulkGenerateTitle', 'Bulk Generate consecutive desks for new hall/branch')}
          >
            <Layers size={14} aria-hidden="true" />
            <span>{tOr('bulkGenerateBtn', 'Bulk Generate Seats')}</span>
          </button>

          <button
            type="button"
            data-testid="admin_seat_matrix-bulk-delete-btn"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-3.5 py-2 text-xs font-semibold text-danger-text shadow-card hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity cursor-pointer"
            onClick={onOpenBulkDelete}
            title={tOr('bulkDeleteTitle', 'Bulk remove unoccupied FREE seats by range')}
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>{tOr('bulkDeleteBtn', 'Bulk Delete')}</span>
          </button>

          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3.5 py-2 text-xs font-medium text-info-text hover:opacity-90 motion-safe:transition-opacity shadow-card"
            onClick={onExportCsv}
            title={tOr('exportCsvTitle', 'Export Seat Matrix to CSV')}
          >
            <Download size={14} strokeWidth={2} aria-hidden="true" />
            <span>{tOr('exportCsvBtn', 'Export CSV')}</span>
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-medium text-success-text hover:opacity-90 motion-safe:transition-opacity shadow-card"
            onClick={onExportExcel}
            title={tOr('exportExcelTitle', 'Export Formatted Seat Matrix to Excel (.xls)')}
          >
            <FileSpreadsheet size={14} strokeWidth={2} aria-hidden="true" />
            <span>{tOr('exportExcelBtn', 'Excel')}</span>
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3.5 py-2 text-xs font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors shadow-card"
            onClick={onPrintRoster}
            title={tOr('printRosterTitle', 'Print Floor Plan & Seat Matrix Roster')}
          >
            <Printer size={14} strokeWidth={2} aria-hidden="true" />
            <span>{t('print')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
