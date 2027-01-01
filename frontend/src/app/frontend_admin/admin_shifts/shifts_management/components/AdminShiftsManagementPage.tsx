'use client';
// RESPONSIBILITY: AdminShiftsManagementPage view owned by admin_shifts_management.

import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { AdminShiftsManagementAddModal } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementAddModal';
import { AdminShiftsManagementCard } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementCard';
import { AdminShiftsManagementDeleteDialog } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementDeleteDialog';
import { AdminShiftsManagementEditModal } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementEditModal';
import { AdminShiftsManagementImportModal } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementImportModal';
import { AdminShiftsManagementKpiGrid } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementKpiGrid';
import { useAdminShiftsManagementData } from '@/app/frontend_admin/admin_shifts/shifts_management/hooks/useAdminShiftsManagementData';
import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import { serializeAdminShiftsCsv } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/AdminShiftsManagementCsvUtils';
import { formatShiftTime12h } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/formatAdminShiftsManagementTime';
import { resolveAdminShiftsManagementErrorMessage } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/resolveAdminShiftsManagementErrorMessage';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { Clock, Download, Plus, Printer, Search, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

const SECONDARY_BTN_CLS = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 py-2 font-medium text-primary-text motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 justify-start cursor-pointer';

function toLocalCalendarIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Admin Shift overview and shift configuration. */
export function AdminShiftsManagementPage() {
  const t = useTranslations('ADMIN_SHIFTS');
  const { branches, selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const fallbackBranchId = selectedBranch?.id ?? (branches && branches.length > 0 ? branches[0]?.id : undefined);
  const {
    shifts, isLoading, isError, error, refetch,
    handleToggleShiftActive, handleDeleteShift, handleSaveShift,
    handleAddShift: submitAddShift, handleImportShifts: submitImportShifts,
    addShiftError, clearAddShiftError,
  } = useAdminShiftsManagementData(selectedBranchId, selectedBranch?.name, branches ?? []);
  const handleAddShift = (newShift: AdminShiftsShift) => submitAddShift(newShift, fallbackBranchId);

  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [searchInput, setSearchInput] = useState(searchQuery);
  const prevSearchQueryRef = useRef(searchQuery);
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | 'active' | 'inactive'>('status', 'all', { validValues: ['all', 'active', 'inactive'] });

  useEffect(() => {
    if (prevSearchQueryRef.current !== searchQuery) {
      prevSearchQueryRef.current = searchQuery;
      setSearchInput(searchQuery);
    }
  }, [searchQuery]);

  useEffect(() => {
    if (searchInput === searchQuery) return;
    const timer = setTimeout(() => {
      prevSearchQueryRef.current = searchInput;
      setSearchQuery(searchInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, searchQuery, setSearchQuery]);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(9);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<AdminShiftsShift | null>(null);
  const [deletingShift, setDeletingShift] = useState<AdminShiftsShift | null>(null);
  const [deactivatingShift, setDeactivatingShift] = useState<AdminShiftsShift | null>(null);

  const branchScopedShifts = useMemo(() => shifts.filter((shift) => {
    if (!isAllBranches && selectedBranch) {
      return shift.branchId === selectedBranch.id;
    }
    return true;
  }), [shifts, isAllBranches, selectedBranch]);

  const visibleShifts = useMemo(() => branchScopedShifts.filter((shift) => {
    if (statusFilter === 'active' && !shift.active) return false;
    if (statusFilter === 'inactive' && shift.active) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchesName = shift.name.toLowerCase().includes(q);
      const matchesTimes = `${shift.startTime} ${shift.endTime} ${formatShiftTime12h(shift.startTime)} ${formatShiftTime12h(shift.endTime)}`.toLowerCase().includes(q);
      const matchesBranch = shift.branchName?.toLowerCase().includes(q) ?? false;
      if (!matchesName && !matchesTimes && !matchesBranch) return false;
    }
    return true;
  }), [branchScopedShifts, statusFilter, searchQuery]);

  useEffect(() => {
    setPage(0);
  }, [searchQuery, statusFilter, selectedBranchId, isAllBranches]);

  const paginatedShifts = useMemo(
    () => visibleShifts.slice(page * pageSize, (page + 1) * pageSize),
    [visibleShifts, page, pageSize],
  );

  const shiftStats = useMemo(() => {
    const total = branchScopedShifts.length;
    const active = branchScopedShifts.filter((s) => s.active).length;
    const totalCapacity = branchScopedShifts.reduce((acc, s) => acc + (s.capacity || 0), 0);
    const totalOccupancy = branchScopedShifts.reduce((acc, s) => acc + (s.occupancy || 0), 0);
    const avgOccupancy = totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0;
    return { total, active, totalCapacity, totalOccupancy, avgOccupancy };
  }, [branchScopedShifts]);

  const exportCsv = () => {
    const blob = new Blob([serializeAdminShiftsCsv(visibleShifts)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `admin-shifts-${toLocalCalendarIsoDate()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
              <Clock size={13} aria-hidden="true" />
              {t('mgmtHeroBadge')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">{t('shiftsTitle')}</h1>
          <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">{t('shiftsSubtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 admin-shared-action-row">
          <button
            type="button" data-testid="admin_shifts-page-control-add-shift"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 font-medium text-on-primary motion-safe:transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card cursor-pointer"
            onClick={() => setIsAddModalOpen(true)}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" /> {t('addShiftBtn')}
          </button>
          <button type="button" data-testid="admin_shifts-page-control-001" className={SECONDARY_BTN_CLS} onClick={() => setIsImportModalOpen(true)} title={t('importCsvTitle')}>
            <Upload size={18} strokeWidth={2} aria-hidden="true" />{t('import')}
          </button>
          <button type="button" data-testid="admin_shifts-page-control-002" className={SECONDARY_BTN_CLS} disabled={visibleShifts.length === 0} onClick={exportCsv}>
            <Download size={18} strokeWidth={2} aria-hidden="true" />{t('csv')}
          </button>
          <button type="button" data-testid="admin_shifts-page-control-003" className={SECONDARY_BTN_CLS} disabled={visibleShifts.length === 0} onClick={() => window.print()}>
            <Printer size={18} strokeWidth={2} aria-hidden="true" />{t('print')}
          </button>
        </div>
      </div>

      <AdminShiftsManagementKpiGrid
        total={shiftStats.total} active={shiftStats.active}
        totalCapacity={shiftStats.totalCapacity} totalOccupancy={shiftStats.totalOccupancy}
        avgOccupancy={shiftStats.avgOccupancy} selectedBranchName={selectedBranch?.name}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-card p-4 shadow-card">
        <div className="relative flex-1 min-w-0 max-w-md">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input id="adm-shifts-management-page-search-input" name="adm-shifts-management-page-search-input"
            maxLength={100} type="text" value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('searchShiftsPlaceholder')}
            className="min-h-11 w-full rounded-md border border-border bg-input ps-9 pe-3 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {(['all', 'active', 'inactive'] as const).map((filter) => (
            <button
              key={filter} type="button" onClick={() => setStatusFilter(filter)}
              className={`inline-flex min-h-11 items-center rounded-md px-3 py-2 text-xs font-medium uppercase tracking-wider motion-safe:transition-colors cursor-pointer ${
                statusFilter === filter ? 'bg-primary text-on-primary font-semibold' : 'bg-surface-highlight text-text-secondary hover:text-text-primary'
              }`}
            >
              {filter === 'all' ? t('filterAllShifts') : filter === 'active' ? t('filterActiveShifts') : t('filterInactiveShifts')}
            </button>
          ))}
        </div>
      </div>

      {isError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>
            {resolveAdminShiftsManagementErrorMessage(error, {
              network: t('errorNetwork'),
              timeout: t('errorTimeout'),
              generic: t('loadShiftsError'),
            })}
          </span>
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer">
            {t('retry')}
          </button>
        </div>
      ) : isLoading && visibleShifts.length === 0 ? (
        <div role="status" className="flex min-h-48 items-center justify-center rounded-xl border border-border bg-card p-6 text-sm text-text-secondary">
          {t('loadingShifts')}
        </div>
      ) : visibleShifts.length === 0 ? (
        <div data-testid="admin_shifts-page-state-004" className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-6 text-center">
          <p data-testid="admin_shifts-page-state-005" className="mb-1 text-3xl">🕐</p>
          <p data-testid="admin_shifts-page-state-006" className="text-sm font-semibold text-text-primary">{t('noShiftsDefined')}</p>
          <p data-testid="admin_shifts-page-state-007" className="text-sm text-text-secondary">{t('noShiftsConfigured')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {paginatedShifts.map((shift) => (
              <AdminShiftsManagementCard
                key={shift.id} shift={shift} onEdit={setEditingShift}
                onToggleActive={(id) => { if (shift.active) setDeactivatingShift(shift); else void handleToggleShiftActive(id); }}
                onDelete={(id) => setDeletingShift(shifts.find((s) => s.id === id) ?? shift)}
              />
            ))}
          </div>
          <AdminTablePagination
            id="admin-shifts-mgmt-page-size" page={page} pageSize={pageSize}
            pageSizeOptions={[9, 18, 36]} totalRows={visibleShifts.length} totalCount={visibleShifts.length}
            onPageChange={setPage} onPageSizeChange={setPageSize}
            labels={{
              showing: t('paginationShowing'), of: t('paginationOf'), results: t('paginationResults'),
              rowsPerPage: t('paginationRowsPerPage'), previous: t('paginationPrevious'),
              next: t('paginationNext'), page: t('paginationPage'),
            }}
          />
        </div>
      )}

      <AdminShiftsManagementAddModal
        isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)}
        onAddShift={(newShift) => handleAddShift(newShift)} selectedBranchName={selectedBranch?.name}
        submitError={addShiftError} onClearSubmitError={clearAddShiftError}
      />
      <AdminShiftsManagementEditModal
        isOpen={Boolean(editingShift)} onClose={() => setEditingShift(null)}
        shift={editingShift} onSaveShift={handleSaveShift} branches={branches ?? []}
      />
      <AdminShiftsManagementImportModal
        isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)}
        onImportShifts={(newShifts) => { void submitImportShifts(newShifts, fallbackBranchId, branches ?? []); }}
        defaultBranchName={selectedBranch?.name || 'All Branches'}
      />
      <AdminShiftsManagementDeleteDialog
        shift={deletingShift} t={t} onCancel={() => setDeletingShift(null)}
        onConfirm={(shiftId) => { void handleDeleteShift(shiftId); setDeletingShift(null); }}
      />
      <Dialog open={Boolean(deactivatingShift)} onOpenChange={(open) => { if (!open) setDeactivatingShift(null); }}>
        <DialogContent className="space-y-4 rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog max-w-md">
          <DialogTitle className="text-base font-bold text-text-primary">{t('deactivateShiftTitle')}</DialogTitle>
          <DialogDescription className="text-xs text-text-secondary">
            {t('deactivateShiftPromptForName', { name: deactivatingShift?.name ?? '' })}
          </DialogDescription>
          <DialogFooter className="flex justify-end gap-2 pt-2 border-t border-border">
            <button type="button" onClick={() => setDeactivatingShift(null)} className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{t('cancel')}</button>
            <button type="button" onClick={() => { if (deactivatingShift) { void handleToggleShiftActive(deactivatingShift.id); setDeactivatingShift(null); } }} className="inline-flex min-h-11 items-center rounded-xl bg-warning px-4 py-2 text-xs font-semibold text-on-warning shadow-card hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{t('deactivateBtn')}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminShiftsManagementPage;
