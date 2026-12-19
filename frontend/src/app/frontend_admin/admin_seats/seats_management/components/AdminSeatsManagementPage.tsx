'use client';
// Responsibility: AdminSeatsManagementPage component owned by admin_seats; responsibility folder: admin_seats_components_views.
import { ApiResponseError } from '@/lib/apiSchema';
import { AdminSeatFormModal } from '@/app/frontend_admin/admin_seats/seats_management/components/AdminSeatFormModal';
import { AdminSeatsManagementKpiGrid } from '@/app/frontend_admin/admin_seats/seats_management/components/AdminSeatsManagementKpiGrid';
import {
  ADMIN_SEATS_MANAGEMENT_STATUS_OPTIONS,
  ADMIN_SEATS_SEAT_STATUS_BADGE_CLASS,
} from '@/app/frontend_admin/admin_seats/seats_management/constants/AdminSeatsManagementConstants';
import {
  mapUiStatusToBackend,
  useAdminSeatsManagementData,
} from '@/app/frontend_admin/admin_seats/seats_management/hooks/useAdminSeatsManagementData';
import type { Seat, SeatStatus } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';
import { printMasterSeatsRoster } from '@/app/frontend_admin/admin_seats/seats_management/utils/adminSeatsManagementPrintHtml';
import {
  exportMasterSeatsCsv,
  exportMasterSeatsExcel,
} from '@/app/frontend_admin/admin_seats/seats_management/utils/adminSeatsManagementSpreadsheet';
import { matchesAdminSeatsFilter } from '@/app/frontend_admin/admin_seats/seats_management/utils/AdminSeatsManagementFilterUtils';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { DataGrid, type DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { AlertOctagon, Armchair, ChevronDown, Download, FileSpreadsheet, Pencil, Plus, Printer, Search, Trash2, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

function renderSeatNoCell({ data }: { data: Seat }) {
  return <span className="font-mono text-sm font-semibold text-primary">{data.seatNo}</span>;
}

function renderBranchCell({ data }: { data: Seat }) {
  return <span className="font-medium text-primary">{data.branch}</span>;
}

export function AdminSeatsManagementPage() {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('admin-seats-admin-seats-seat-management-page-1-page', 0);

  const t = useTranslations('ADMIN_SEATS');
  const { branches, selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const {
    seats,
    isLoading,
    isError,
    error,
    refetch,
    isUpdating,
    handleToggleMaintenance,
    handleToggleBroken,
    createSeat,
    updateSeat,
    deleteSeat,
  } = useAdminSeatsManagementData(
    selectedBranchId,
    selectedBranch?.name,
    branches ?? []
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingSeat, setEditingSeat] = useState<Seat | null>(null);
  const [confirmDeleteSeat, setConfirmDeleteSeat] = useState<Seat | null>(null);
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('search', '');
  const [searchInput, setSearchInput] = useState(search);
  useEffect(() => setSearchInput(search), [search]);
  useEffect(() => {
    const timeoutId = window.setTimeout(() => setSearch(searchInput), 300);
    return () => window.clearTimeout(timeoutId);
  }, [searchInput, setSearch]);
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | SeatStatus>('statusFilter', 'all', { validValues: ['all', 'Working', 'Maintenance', 'Broken'] });

  const branchScopedSeats = useMemo(() => {
    return seats.filter((seat) => (
      isAllBranches ||
      !selectedBranch ||
      (seat.branchId ? seat.branchId === selectedBranch.id : false) ||
      seat.branch.toLowerCase().includes(selectedBranch.name.toLowerCase()) ||
      selectedBranch.name.toLowerCase().includes(seat.branch.toLowerCase())
    ));
  }, [seats, isAllBranches, selectedBranch]);

  const stats = useMemo(() => {
    const total = branchScopedSeats.length;
    const working = branchScopedSeats.filter((s) => s.status === 'Working').length;
    const maintenance = branchScopedSeats.filter((s) => s.status === 'Maintenance').length;
    const broken = branchScopedSeats.filter((s) => s.status === 'Broken').length;
    return { total, working, maintenance, broken };
  }, [branchScopedSeats]);

  const filtered = branchScopedSeats.filter((seat) => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    const matchesSearch = [seat.seatNo, seat.branch, seat.assignedTo]
      .some((value) => value.toLocaleLowerCase().includes(normalizedSearch));
    return matchesSearch && matchesAdminSeatsFilter(seat.status, statusFilter);
  });

  const colDefs = useMemo<readonly DataGridColumn<Seat>[]>(() => [
    { field: 'seatNo', headerName: t('seatNumber'), flex: 1, sortable: true, cellRenderer: renderSeatNoCell },
    { field: 'branch', headerName: t('branch'), flex: 2, sortable: true, cellRenderer: renderBranchCell },
    {
      field: 'status',
      headerName: t('status'),
      flex: 1.2,
      sortable: true,
      cellRenderer: ({ data }) => {
        const value = data.status;
        const statusKey = ADMIN_SEATS_MANAGEMENT_STATUS_OPTIONS.find((option) => option.value === value)?.labelKey ?? 'statusUnknown';
        return (
          <span
            data-testid="admin_seats-page-state-001"
            className={ADMIN_SEATS_SEAT_STATUS_BADGE_CLASS[value as SeatStatus] ?? 'inline-flex min-h-6 items-center gap-1 rounded-full border border-border bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-secondary'}
          >
            <span className="mr-1.5 inline-block size-1.5 shrink-0 rounded-full bg-current align-middle" />{t(statusKey)}
          </span>
        );
      },
    },
    { field: 'assignedTo', headerName: t('assignedTo'), flex: 2, sortable: true, cellClass: 'text-sm text-text-secondary' },
    { field: 'lastMaintenance', headerName: t('lastMaintenance'), flex: 1.5, sortable: true, cellClass: 'text-sm text-text-secondary' },
    {
      headerName: t('actions'),
      flex: 1.8,
      sortable: false,
      cellRenderer: ({ data }) => {
        const isAssigned = Boolean(data.assignedTo && data.assignedTo !== '—' && data.assignedTo !== '-');
        return (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              disabled={isUpdating}
              data-testid="admin_seats-page-control-002"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card text-text-secondary motion-safe:transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
              title={data.status === 'Working' ? t('markMaintenance') : t('markWorking')}
              aria-label={t('viewMaintenanceLog')}
              onClick={() => handleToggleMaintenance(data)}
            >
              <Wrench size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isUpdating}
              data-testid={`admin_seats-page-broken-${data.id}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card text-text-secondary motion-safe:transition-colors hover:bg-surface-hover hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
              title={data.status === 'Broken' ? t('markWorking') : t('markBroken')}
              aria-label={data.status === 'Broken' ? t('markWorking') : t('markBroken')}
              onClick={() => handleToggleBroken(data)}
            >
              <AlertOctagon size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isUpdating}
              data-testid={`admin_seats-page-edit-${data.id}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card text-text-secondary motion-safe:transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
              title={t('editSeat')}
              aria-label={t('editSeat')}
              onClick={() => {
                setEditingSeat(data);
                setFormOpen(true);
              }}
            >
              <Pencil size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isUpdating || isAssigned}
              data-testid={`admin_seats-page-delete-${data.id}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card text-text-secondary motion-safe:transition-colors hover:bg-surface-hover hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
              title={t('deleteSeat')}
              aria-label={t('deleteSeat')}
              onClick={() => setConfirmDeleteSeat(data)}
            >
              <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ], [handleToggleBroken, handleToggleMaintenance, isUpdating, t]);

  const branchLabel = selectedBranch ? selectedBranch.name : t('allBranchesLabel');

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-info bg-info-bg px-2.5 py-0.5 text-xs font-semibold text-info-text">
              <Armchair size={13} aria-hidden="true" />
              {t('inventoryBadge')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">{t('seatsTitle')}</h1>
          <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">{t('seatsSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="admin_seats-page-add-btn"
            onClick={() => {
              setEditingSeat(null);
              setFormOpen(true);
            }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:opacity-95 motion-safe:transition-opacity shadow-card"
          >
            <Plus size={14} aria-hidden="true" />
            <span>{t('addSeatTitle')}</span>
          </button>
          <button
            type="button"
            onClick={() => exportMasterSeatsCsv(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3.5 py-2 text-xs font-semibold text-info-text hover:opacity-90 motion-safe:transition-opacity disabled:opacity-40 disabled:cursor-not-allowed shadow-card"
            title={t('exportCsv')}
          >
            <Download size={14} aria-hidden="true" />
            <span>{t('exportCsv')}</span>
          </button>
          <button
            type="button"
            onClick={() => exportMasterSeatsExcel(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-opacity disabled:opacity-40 disabled:cursor-not-allowed shadow-card"
            title={t('exportExcel')}
          >
            <FileSpreadsheet size={14} aria-hidden="true" />
            <span>{t('exportExcel')}</span>
          </button>
          <button
            type="button"
            onClick={() => printMasterSeatsRoster(filtered, branchLabel)}
            disabled={filtered.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-card"
            title={t('print')}
          >
            <Printer size={14} aria-hidden="true" />
            <span>{t('print')}</span>
          </button>
        </div>
      </div>

      <AdminSeatsManagementKpiGrid
        total={stats.total}
        working={stats.working}
        maintenance={stats.maintenance}
        broken={stats.broken}
        branchLabel={branchLabel}
        labels={{
          totalInventory: t('totalInventory'),
          workingDesks: t('workingDesks'),
          fullyOperational: t('fullyOperational'),
          maintenance: t('statusMaintenance'),
          scheduledRepairs: t('scheduledRepairs'),
          outOfOrder: t('outOfOrder'),
          defectiveBroken: t('defectiveBroken'),
        }}
      />

      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" strokeWidth={2} aria-hidden="true" />
          <input
            maxLength={100}
            type="text"
            aria-label={t('searchSeatsPlaceholder')}
            placeholder={t('searchSeatsPlaceholder')}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 pl-10 text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <div className="relative min-w-0 sm:w-56">
          <select
            aria-label={t('status')}
            data-testid="admin_seats-page-control-003"
            className="min-h-11 w-full appearance-none rounded-md border border-border bg-input px-3 py-2 pr-9 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | SeatStatus)}
          >
            <option value="all">{t('allStatuses')}</option>
            {ADMIN_SEATS_MANAGEMENT_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary" strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{error instanceof ApiResponseError ? error.message : t('loadSeatsFailed')}</span>
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            {t('retry')}
          </button>
        </div>
      )}

      {isLoading && filtered.length === 0 ? (
        <div role="status" className="flex min-h-48 items-center justify-center rounded-xl border border-border bg-card p-6 text-sm text-text-secondary">
          {t('loadingSeats')}
        </div>
      ) : filtered.length === 0 ? (
        <div data-testid="admin_seats-page-state-004" className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-6 text-center">
          <p data-testid="admin_seats-page-state-005" className="mb-1 text-3xl">🪑</p>
          <p data-testid="admin_seats-page-state-006" className="text-sm font-semibold text-text-primary">{t('noSeatsFound')}</p>
          <p data-testid="admin_seats-page-state-007" className="text-sm text-text-secondary">{t('noSeatsMatch')}</p>
        </div>
      ) : (
        <div className="min-w-0 overflow-x-auto rounded-lg border border-border bg-card min-h-96">
          <DataGrid rowData={filtered} columnDefs={colDefs} rowHeight={52} page={urlTablePage0} onPageChange={setUrlTablePage0} />
        </div>
      )}

      <AdminSeatFormModal
        open={formOpen}
        editingSeat={editingSeat}
        branches={branches ?? []}
        defaultBranchId={!isAllBranches && selectedBranch ? selectedBranch.id : (branches?.[0]?.id ?? '')}
        isSubmitting={isUpdating}
        t={t}
        onClose={() => {
          setFormOpen(false);
          setEditingSeat(null);
        }}
        onSubmit={async ({ branchId, seatCode, zoneLabel, status, maintenanceNote }) => {
          if (editingSeat) {
            await updateSeat({
              seatId: editingSeat.id,
              seatCode,
              zoneLabel: zoneLabel || undefined,
              status: mapUiStatusToBackend(status),
              maintenanceNote: maintenanceNote || undefined,
              ...(status !== 'Working' ? { lastMaintenanceDate: new Date().toISOString().slice(0, 10) } : {}),
            });
          } else {
            await createSeat({
              branchId,
              seatCode,
              zoneLabel: zoneLabel || undefined,
              status: mapUiStatusToBackend(status),
              maintenanceNote: maintenanceNote || undefined,
            });
          }
          setFormOpen(false);
          setEditingSeat(null);
        }}
      />

      {confirmDeleteSeat && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-seat-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop p-4 backdrop-blur-sm"
          data-testid="admin-seat-delete-modal"
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-overlay p-6 shadow-dialog">
            <h2 id="admin-seat-delete-title" className="text-base font-bold text-text-primary">
              {t('deleteSeat')}
            </h2>
            <p className="mt-2 text-xs text-text-secondary">
              {t('deleteSeatConfirm', { seatNo: confirmDeleteSeat.seatNo })}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteSeat(null)}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                data-testid="admin-seat-delete-confirm"
                onClick={async () => {
                  const target = confirmDeleteSeat;
                  await deleteSeat(target);
                  setConfirmDeleteSeat(null);
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-95 disabled:opacity-50"
              >
                {t('confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
