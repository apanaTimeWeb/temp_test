'use client';
// RESPONSIBILITY: AdminShiftsManagementPage component owned by admin_shifts; responsibility folder: admin_shifts_components_views.

import { ApiResponseError } from '@/lib/apiSchema';
import { AdminShiftsManagementAddModal } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementAddModal';
import { AdminShiftsManagementCard } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementCard';
import { AdminShiftsManagementEditModal } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementEditModal';
import { AdminShiftsManagementImportModal } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementImportModal';
import { AdminShiftsManagementKpiGrid } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementKpiGrid';
import { useAdminShiftsManagementData } from '@/app/frontend_admin/admin_shifts/shifts_management/hooks/useAdminShiftsManagementData';
import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import { serializeAdminShiftsCsv } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/AdminShiftsManagementCsvUtils';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { Clock, Download, Plus, Printer, Search, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

/** Admin Shift overview and shift configuration. */
export function AdminShiftsManagementPage() {
  const t = useTranslations('ADMIN_SHIFTS');
  const { branches, selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const fallbackBranchId = selectedBranch?.id ?? (branches && branches.length > 0 ? branches[0]?.id : undefined);
  const {
    shifts,
    isLoading,
    isError,
    error,
    refetch,
    handleToggleShiftActive,
    handleDeleteShift,
    handleSaveShift,
    handleAddShift: submitAddShift,
    handleImportShifts: submitImportShifts,
  } = useAdminShiftsManagementData(selectedBranchId, selectedBranch?.name, branches ?? []);
  const handleAddShift = (newShift: AdminShiftsShift) => submitAddShift(newShift, fallbackBranchId);

  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | 'active' | 'inactive'>('status', 'all', { validValues: ['all', 'active', 'inactive'] });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(9);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<AdminShiftsShift | null>(null);
  const [deletingShift, setDeletingShift] = useState<AdminShiftsShift | null>(null);

  const visibleShifts = useMemo(() => {
    return shifts.filter((shift) => {
      if (!isAllBranches && selectedBranch) {
        if (shift.branchId) {
          if (shift.branchId !== selectedBranch.id) return false;
        } else if (shift.branchName && shift.branchName !== 'All Branches') {
          if (shift.branchName.trim().toLowerCase() !== selectedBranch.name.trim().toLowerCase()) return false;
        }
      }
      if (statusFilter === 'active' && !shift.active) return false;
      if (statusFilter === 'inactive' && shift.active) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = shift.name.toLowerCase().includes(q);
        const matchesTimes = `${shift.startTime} ${shift.endTime}`.toLowerCase().includes(q);
        const matchesBranch = shift.branchName?.toLowerCase().includes(q) ?? false;
        if (!matchesName && !matchesTimes && !matchesBranch) return false;
      }
      return true;
    });
  }, [shifts, isAllBranches, selectedBranch, statusFilter, searchQuery]);

  useEffect(() => {
    setPage(0);
  }, [searchQuery, statusFilter, selectedBranchId, isAllBranches]);

  const paginatedShifts = useMemo(() => {
    return visibleShifts.slice(page * pageSize, (page + 1) * pageSize);
  }, [visibleShifts, page, pageSize]);

  const shiftStats = useMemo(() => {
    const total = visibleShifts.length;
    const active = visibleShifts.filter((s) => s.active).length;
    const totalCapacity = visibleShifts.reduce((acc, s) => acc + (s.capacity || 0), 0);
    const totalOccupancy = visibleShifts.reduce((acc, s) => acc + (s.occupancy || 0), 0);
    const avgOccupancy = totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0;
    return { total, active, totalCapacity, totalOccupancy, avgOccupancy };
  }, [visibleShifts]);

  const exportCsv = () => {
    const blob = new Blob([serializeAdminShiftsCsv(visibleShifts)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `admin-shifts-${new Date().toISOString().slice(0, 10)}.csv`;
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary">
              <Clock size={13} aria-hidden="true" />
              {t('mgmtHeroBadge')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">{t('shiftsTitle')}</h1>
          <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">{t('shiftsSubtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 admin-shared-action-row">
          <button
            type="button"
            data-testid="admin_shifts-page-control-add-shift"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 font-medium text-on-primary motion-safe:transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shadow-card cursor-pointer"
            onClick={() => setIsAddModalOpen(true)}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" /> {t('addShiftBtn')}
          </button>
          <button
            type="button"
            data-testid="admin_shifts-page-control-001"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 py-2 font-medium text-primary motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary justify-start cursor-pointer"
            onClick={() => setIsImportModalOpen(true)}
            title={t('importCsvTitle')}
          >
            <Upload size={18} strokeWidth={2} aria-hidden="true" />{t('import')}
          </button>
          <button
            type="button"
            data-testid="admin_shifts-page-control-002"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 py-2 font-medium text-primary motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 justify-start cursor-pointer"
            disabled={visibleShifts.length === 0}
            onClick={exportCsv}
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />{t('csv')}
          </button>
          <button
            type="button"
            data-testid="admin_shifts-page-control-003"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 py-2 font-medium text-primary motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 justify-start cursor-pointer"
            disabled={visibleShifts.length === 0}
            onClick={() => window.print()}
          >
            <Printer size={18} strokeWidth={2} aria-hidden="true" />{t('print')}
          </button>
        </div>
      </div>

      <AdminShiftsManagementKpiGrid
        total={shiftStats.total}
        active={shiftStats.active}
        totalCapacity={shiftStats.totalCapacity}
        totalOccupancy={shiftStats.totalOccupancy}
        avgOccupancy={shiftStats.avgOccupancy}
        selectedBranchName={selectedBranch?.name}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-card p-4 shadow-card">
        <div className="relative flex-1 min-w-0 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input
            maxLength={100}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchShiftsPlaceholder')}
            className="min-h-11 w-full rounded-md border border-border bg-input pl-9 pr-3 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {(['all', 'active', 'inactive'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`inline-flex min-h-11 items-center rounded-md px-3 py-2 text-xs font-medium uppercase tracking-wider motion-safe:transition-colors cursor-pointer ${
                  statusFilter === filter ? 'bg-primary text-on-primary font-semibold' : 'bg-surface-highlight text-text-secondary hover:text-text-primary'
                }`}
              >
                {filter === 'all' ? t('filterAllShifts') : filter === 'active' ? t('filterActiveShifts') : t('filterInactiveShifts')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{error instanceof ApiResponseError ? error.message : t('loadShiftsError')}</span>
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
                key={shift.id}
                shift={shift}
                onEdit={setEditingShift}
                onToggleActive={handleToggleShiftActive}
                onDelete={(id) => {
                  const found = shifts.find((s) => s.id === id) ?? shift;
                  setDeletingShift(found);
                }}
              />
            ))}
          </div>
          <AdminTablePagination
            id="admin-shifts-mgmt-page-size"
            page={page}
            pageSize={pageSize}
            pageSizeOptions={[9, 18, 36]}
            totalRows={visibleShifts.length}
            totalCount={visibleShifts.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            labels={{
              showing: t('paginationShowing'),
              of: t('paginationOf'),
              results: t('paginationResults'),
              rowsPerPage: t('paginationRowsPerPage'),
              previous: t('paginationPrevious'),
              next: t('paginationNext'),
              page: t('paginationPage'),
            }}
          />
        </div>
      )}

      <AdminShiftsManagementAddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddShift={(newShift) => { void handleAddShift(newShift); }}
        selectedBranchName={selectedBranch?.name}
      />
      <AdminShiftsManagementEditModal
        isOpen={Boolean(editingShift)}
        onClose={() => setEditingShift(null)}
        shift={editingShift}
        onSaveShift={handleSaveShift}
        branches={branches ?? []}
      />
      <AdminShiftsManagementImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportShifts={(newShifts) => { void submitImportShifts(newShifts, fallbackBranchId, branches ?? []); }}
        defaultBranchName={selectedBranch?.name || 'All Branches'}
      />

      <Dialog open={Boolean(deletingShift)} onOpenChange={(open) => { if (!open) setDeletingShift(null); }}>
        <DialogContent className="space-y-4 rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog max-w-md">
          <DialogTitle className="text-base font-bold text-text-primary">{t('deleteShiftDialogTitle')}</DialogTitle>
          <DialogDescription className="text-xs text-text-secondary">
            {deletingShift && deletingShift.occupancy > 0
              ? t('deleteShiftOccupiedWarning', { count: deletingShift.occupancy })
              : t('deleteShiftDialogPrompt', { name: deletingShift?.name ?? '' })}
          </DialogDescription>
          <DialogFooter className="flex justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={() => setDeletingShift(null)}
              className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (deletingShift) {
                  void handleDeleteShift(deletingShift.id);
                  setDeletingShift(null);
                }
              }}
              className="rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger shadow-card hover:opacity-90 cursor-pointer"
            >
              {t('deleteConfirmBtn')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminShiftsManagementPage;
