'use client';
// RESPONSIBILITY: Page header actions, view toggle, export/print buttons, and inline add-locker form for lockers_matrix.

import type { LockerPricingPolicy } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixSettingsModal';
import { formatAdminLockersMatrixCurrency } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/formatAdminLockersMatrixCurrency';
import { Download, FileSpreadsheet, KeyRound, Layers, LayoutGrid, List, Plus, Printer, Settings, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface AdminLockersMatrixHeaderProps {
  selectedBranchName?: string;
  viewMode: 'grid' | 'table';
  onViewModeChange: (mode: 'grid' | 'table') => void;
  isAddOpen: boolean;
  onToggleAdd: () => void;
  newLockerCode: string;
  onNewLockerCodeChange: (val: string) => void;
  isCreatingLocker: boolean;
  onCreateLockerSubmit: () => void;
  onOpenBulk: () => void;
  onOpenBulkDelete: () => void;
  onOpenSettings: () => void;
  pricingPolicy: LockerPricingPolicy;
  hasVisibleLockers: boolean;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
}

export function AdminLockersMatrixHeader({
  selectedBranchName,
  viewMode,
  onViewModeChange,
  isAddOpen,
  onToggleAdd,
  newLockerCode,
  onNewLockerCodeChange,
  isCreatingLocker,
  onCreateLockerSubmit,
  onOpenBulk,
  onOpenBulkDelete,
  onOpenSettings,
  pricingPolicy,
  hasVisibleLockers,
  onExportCsv,
  onExportExcel,
  onPrint,
}: AdminLockersMatrixHeaderProps) {
  const t = useTranslations('ADMIN_LOCKERS');
  const locale = useLocale();
  const tOr = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0])
      ? t(key as Parameters<typeof t>[0])
      : fallback;

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
            {tOr('lockerBadgeCustody', 'Locker Asset Custody & Allocation')}
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary flex items-center gap-2 mt-1">
            <KeyRound size={22} className="text-primary-text" aria-hidden="true" />
            {selectedBranchName ? `${selectedBranchName} ${t('lockerMatrixTitle')}` : t('lockerMatrixTitle')}
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            {tOr('lockerHeaderSubtitle', 'Real-time visual locker inventory, student key allotment, and branch maintenance audit')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 bg-card p-1 rounded-xl border border-border">
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              <LayoutGrid size={14} aria-hidden="true" /> {tOr('lockerGridViewBtn', 'Grid View')}
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              <List size={14} aria-hidden="true" /> {tOr('lockerTableViewBtn', 'Table View')}
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleAdd}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-primary bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card cursor-pointer"
          >
            <Plus size={14} aria-hidden="true" />
            <span>{t('addLocker')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenBulk}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-1.5 text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card cursor-pointer"
            title={tOr('lockerBulkGenerateTitle', 'Generate consecutive lockers from X to Y')}
          >
            <Layers size={14} aria-hidden="true" />
            <span>{tOr('lockerBulkGenerateBtn', 'Bulk Generate Lockers')}</span>
          </button>
          <button
            type="button"
            data-testid="admin_lockers_matrix-bulk-delete-btn"
            onClick={onOpenBulkDelete}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-3.5 py-1.5 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card cursor-pointer"
            title={tOr('lockerBulkDeleteTitle', 'Bulk remove unoccupied FREE lockers by range')}
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>{tOr('lockerBulkDeleteBtn', 'Bulk Delete')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-1.5 text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card cursor-pointer"
            title="Configure Monthly Rent & Refundable Security Deposit"
          >
            <Settings size={14} aria-hidden="true" />
            <span>{t('settingsButtonLabel', { amount: formatAdminLockersMatrixCurrency(pricingPolicy.monthlyRent, locale) })}</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            disabled={!hasVisibleLockers}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3.5 py-1.5 text-xs font-semibold text-info-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card cursor-pointer disabled:opacity-40"
            title="Export Locker Allotment List to CSV"
          >
            <Download size={14} aria-hidden="true" />
            <span>{tOr('lockerExportCsvBtn', 'Export CSV')}</span>
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            disabled={!hasVisibleLockers}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3.5 py-1.5 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card cursor-pointer disabled:opacity-40"
            title="Export Locker Allotment List to Excel (.xls)"
          >
            <FileSpreadsheet size={14} aria-hidden="true" />
            <span>{tOr('lockerExportExcelBtn', 'Excel')}</span>
          </button>
          <button
            type="button"
            onClick={onPrint}
            disabled={!hasVisibleLockers}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3.5 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card cursor-pointer disabled:opacity-40"
            title="Print Locker Custody & Allotment Roster"
          >
            <Printer size={14} aria-hidden="true" />
            <span>{t('print')}</span>
          </button>
        </div>
      </div>

      {isAddOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onCreateLockerSubmit();
          }}
          className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card p-3.5 shadow-card"
        >
          <label htmlFor="new-locker-code" className="text-xs font-semibold text-text-secondary">
            New Locker Code:
          </label>
          <input
            id="new-locker-code"
            maxLength={32}
            required
            type="text"
            placeholder="e.g. L-25"
            value={newLockerCode}
            onChange={(e) => onNewLockerCodeChange(e.target.value)}
            className="min-h-11 rounded-xl border border-border-input bg-input px-3 py-1.5 text-xs font-mono text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          <button
            type="submit"
            disabled={isCreatingLocker}
            className="min-h-11 rounded-xl bg-primary px-4 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer disabled:opacity-50"
          >
            {isCreatingLocker ? 'Creating…' : 'Create Locker'}
          </button>
          <button
            type="button"
            onClick={onToggleAdd}
            className="min-h-11 rounded-xl border border-border bg-surface-highlight px-3.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('cancel')}
          </button>
        </form>
      )}
    </>
  );
}

export default AdminLockersMatrixHeader;
