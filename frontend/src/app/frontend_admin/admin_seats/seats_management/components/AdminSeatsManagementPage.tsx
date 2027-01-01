'use client';
// Responsibility: AdminSeatsManagementPage view owned by admin_seats_management.

import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { AdminSeatFormModal } from '@/app/frontend_admin/admin_seats/seats_management/components/AdminSeatFormModal';
import { AdminSeatsManagementDeleteModal } from '@/app/frontend_admin/admin_seats/seats_management/components/AdminSeatsManagementDeleteModal';
import { AdminSeatsManagementKpiGrid } from '@/app/frontend_admin/admin_seats/seats_management/components/AdminSeatsManagementKpiGrid';
import {
  ADMIN_SEATS_MANAGEMENT_FILTER_OPTIONS,
  ADMIN_SEATS_SEAT_STATUS_BADGE_CLASS,
} from '@/app/frontend_admin/admin_seats/seats_management/constants/AdminSeatsManagementConstants';
import {
  mapUiStatusToBackend,
  useAdminSeatsManagementData,
} from '@/app/frontend_admin/admin_seats/seats_management/hooks/useAdminSeatsManagementData';
import type { Seat, SeatStatus } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';
import {
  matchesAdminSeatsFilter,
  toLocalCalendarIsoDate,
} from '@/app/frontend_admin/admin_seats/seats_management/utils/AdminSeatsManagementFilterUtils';
import { printMasterSeatsRoster } from '@/app/frontend_admin/admin_seats/seats_management/utils/adminSeatsManagementPrintHtml';
import {
  exportMasterSeatsCsv,
  exportMasterSeatsExcel,
} from '@/app/frontend_admin/admin_seats/seats_management/utils/adminSeatsManagementSpreadsheet';
import { resolveAdminSeatsManagementErrorMessage } from '@/app/frontend_admin/admin_seats/seats_management/utils/resolveAdminSeatsManagementErrorMessage';
import { DataGrid, type DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { displayValue } from '@/lib/display_value';
import { AlertOctagon, Armchair, ChevronDown, Download, FileSpreadsheet, Pencil, Plus, Printer, Search, Trash2, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const ACTION_BTN_CLS = 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card text-text-secondary motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed';

function renderSeatNoCell({ data }: { data: Seat }) {
  return <span className="font-mono text-sm font-semibold text-primary-text">{data.seatNo}</span>;
}

function renderBranchCell({ data }: { data: Seat }) {
  return <span className="font-medium text-primary-text">{data.branch}</span>;
}

export function AdminSeatsManagementPage() {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('page', 0);
  const t = useTranslations('ADMIN_SEATS');
  const tOr = useCallback(
    (key: string, fallback: string, values?: Record<string, string | number>) =>
      typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback,
    [t],
  );
  const { branches, selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const errorDict = useMemo(() => ({
    network: t('errorNetwork'),
    timeout: t('errorTimeout'),
    quotaExceeded: tOr('errorQuotaExceeded', 'Your plan seat limit has been reached. Upgrade your plan to add more seats.'),
    subscriptionSuspended: tOr('errorSubscriptionSuspended', 'Your subscription is suspended. Please contact support to reactivate.'),
    subscriptionExpired: tOr('errorSubscriptionExpired', 'Your subscription has expired. Please renew your plan before adding seats.'),
    generic: t('loadSeatsFailed'),
  }), [t, tOr]);
  const {
    seats, shifts, isPending, isError, error, refetch, isUpdating,
    handleToggleMaintenance, handleToggleBroken, createSeat, updateSeat, deleteSeat,
  } = useAdminSeatsManagementData(selectedBranchId, selectedBranch?.name, branches ?? [], {
    ...errorDict,
    seatCreated: t('seatCreated'),
    seatUpdated: t('seatUpdated'),
    statusLabel: (st) => t(ADMIN_SEATS_MANAGEMENT_FILTER_OPTIONS.find((o) => o.value === st)?.labelKey ?? 'statusUnknown'),
    statusUpdated: (seatNo, statusLabel) => tOr('seatStatusUpdated', `Seat ${seatNo} marked ${statusLabel}`, { seatNo, status: statusLabel }),
    seatDeleted: (seatNo) => tOr('seatDeletedNamed', `Seat ${seatNo} deleted`, { seatNo }),
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editingSeat, setEditingSeat] = useState<Seat | null>(null);
  const [confirmDeleteSeat, setConfirmDeleteSeat] = useState<Seat | null>(null);
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('search', '');
  const [searchInput, setSearchInput] = useState(search);
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | SeatStatus>('statusFilter', 'all', { validValues: ['all', 'Working', 'Occupied', 'Maintenance', 'Broken'] });

  useEffect(() => setSearchInput(search), [search]);
  const seatFilterSigRef = useRef(`${search}|${statusFilter}`);
  useEffect(() => {
    const nextSig = `${search}|${statusFilter}`;
    if (seatFilterSigRef.current === nextSig) return;
    seatFilterSigRef.current = nextSig;
    setUrlTablePage0(0);
  }, [search, statusFilter, setUrlTablePage0]);
  useEffect(() => {
    const timeoutId = window.setTimeout(() => setSearch(searchInput), 300);
    return () => window.clearTimeout(timeoutId);
  }, [searchInput, setSearch]);

  const branchScopedSeats = useMemo(() => seats.filter((seat) => {
    if (isAllBranches || !selectedBranch) return true;
    if (seat.branchId) return seat.branchId === selectedBranch.id;
    return seat.branch.trim().toLowerCase() === selectedBranch.name.trim().toLowerCase();
  }), [seats, isAllBranches, selectedBranch]);

  const stats = useMemo(() => ({
    total: branchScopedSeats.length,
    working: branchScopedSeats.filter((s) => s.status === 'Working' || s.status === 'Occupied').length,
    maintenance: branchScopedSeats.filter((s) => s.status === 'Maintenance').length,
    broken: branchScopedSeats.filter((s) => s.status === 'Broken').length,
  }), [branchScopedSeats]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    return branchScopedSeats.filter((seat) => {
      if (!matchesAdminSeatsFilter(seat.status, statusFilter)) return false;
      if (!q) return true;
      const assignedSearch = seat.assignedTo === '—' || seat.assignedTo === '-' ? '' : seat.assignedTo;
      return [seat.seatNo, seat.branch, assignedSearch].some((v) => v.toLocaleLowerCase().includes(q));
    });
  }, [branchScopedSeats, search, statusFilter]);

  const exportLabels = useMemo(() => ({
    headers: [t('seatNumber'), t('branch'), t('zoneFloorLabel'), t('status'), t('assignedTo'), t('lastMaintenance'), t('maintenanceNoteLabel')] as const,
    csvSuccess: (count: number) => tOr('exportCsvSuccess', `Exported ${count} seats to CSV`, { count }),
    excelSuccess: (count: number) => tOr('exportExcelSuccess', `Exported ${count} seats to Excel (.xls)`, { count }),
  }), [t, tOr]);

  const handleEdit = (seat: Seat) => { setEditingSeat(seat); setFormOpen(true); };
  const statusOptions = ADMIN_SEATS_MANAGEMENT_FILTER_OPTIONS;
  const colDefs = useMemo<readonly DataGridColumn<Seat>[]>(() => [
    { field: 'seatNo', headerName: t('seatNumber'), flex: 1, minWidth: 96, sortable: true, cellRenderer: renderSeatNoCell },
    { field: 'branch', headerName: t('branch'), flex: 1.5, minWidth: 130, sortable: true, cellRenderer: renderBranchCell },
    { field: 'zoneLabel', headerName: t('zoneFloorLabel'), flex: 1.2, minWidth: 110, sortable: true, cellRenderer: ({ data }) => <span className="block max-w-[10rem] truncate text-sm text-text-secondary" title={displayValue(data.zoneLabel)}>{displayValue(data.zoneLabel)}</span> },
    {
      field: 'status', headerName: t('status'), flex: 1.2, sortable: true,
      cellRenderer: ({ data }) => {
        const value = data.status;
        const statusKey = statusOptions.find((o) => o.value === value)?.labelKey ?? 'statusUnknown';
        return (
          <span data-testid={`admin_seats-page-state-${data.id}`} className={ADMIN_SEATS_SEAT_STATUS_BADGE_CLASS[value as SeatStatus] ?? 'inline-flex min-h-6 items-center gap-1 rounded-full border border-border bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-secondary'}>
            <span className="me-1.5 inline-block size-1.5 shrink-0 rounded-full bg-current align-middle" />{t(statusKey)}
          </span>
        );
      },
    },
    { field: 'assignedTo', headerName: t('assignedTo'), flex: 1.6, minWidth: 130, sortable: true, cellClass: 'text-sm text-text-secondary' },
    { field: 'lastMaintenance', headerName: t('lastMaintenance'), flex: 1.3, minWidth: 120, sortable: true, cellClass: 'text-sm text-text-secondary' },
    { field: 'maintenanceNote', headerName: t('maintenanceNoteLabel'), flex: 1.4, minWidth: 130, sortable: false, cellRenderer: ({ data }) => <span className="block max-w-[12rem] truncate text-sm text-text-secondary" title={displayValue(data.maintenanceNote)}>{displayValue(data.maintenanceNote)}</span> },
    {
      headerName: t('actions'), width: 232, minWidth: 232, pinned: 'right', sortable: false,
      cellRenderer: ({ data }) => {
        const isAssigned = data.status === 'Occupied' || Boolean(data.assignedTo && data.assignedTo !== '—' && data.assignedTo !== '-');
        const maintLbl = data.status === 'Working' ? t('markMaintenance') : t('markWorking');
        const brokenLbl = data.status === 'Broken' ? t('markWorking') : t('markBroken');
        return (
          <div className="flex flex-nowrap items-center justify-end gap-1.5">
            <button type="button" disabled={isUpdating || isAssigned} data-testid={`admin_seats-page-maint-${data.id}`} className={`${ACTION_BTN_CLS} hover:text-primary-text disabled:opacity-40`} title={maintLbl} aria-label={maintLbl} onClick={() => handleToggleMaintenance(data)}><Wrench size={18} strokeWidth={2} aria-hidden="true" /></button>
            <button type="button" disabled={isUpdating || isAssigned} data-testid={`admin_seats-page-broken-${data.id}`} className={`${ACTION_BTN_CLS} hover:text-danger-text disabled:opacity-40`} title={brokenLbl} aria-label={brokenLbl} onClick={() => handleToggleBroken(data)}><AlertOctagon size={18} strokeWidth={2} aria-hidden="true" /></button>
            <button type="button" disabled={isUpdating} data-testid={`admin_seats-page-edit-${data.id}`} className={`${ACTION_BTN_CLS} hover:text-primary-text disabled:opacity-50`} title={t('editSeat')} aria-label={t('editSeat')} onClick={() => handleEdit(data)}><Pencil size={18} strokeWidth={2} aria-hidden="true" /></button>
            <button type="button" disabled={isUpdating || isAssigned} data-testid={`admin_seats-page-delete-${data.id}`} className={`${ACTION_BTN_CLS} hover:text-danger-text disabled:opacity-40`} title={t('deleteSeat')} aria-label={t('deleteSeat')} onClick={() => setConfirmDeleteSeat(data)}><Trash2 size={18} strokeWidth={2} aria-hidden="true" /></button>
          </div>
        );
      },
    },
  ], [handleToggleBroken, handleToggleMaintenance, isUpdating, statusOptions, t]);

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
            type="button" data-testid="admin_seats-page-add-btn"
            onClick={() => { setEditingSeat(null); setFormOpen(true); }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:opacity-95 motion-safe:transition-opacity shadow-card"
          >
            <Plus size={14} aria-hidden="true" /><span>{t('addSeatTitle')}</span>
          </button>
          <button
            type="button" onClick={() => exportMasterSeatsCsv(filtered, exportLabels)} disabled={filtered.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3.5 py-2 text-xs font-semibold text-info-text hover:opacity-90 motion-safe:transition-opacity disabled:opacity-40 disabled:cursor-not-allowed shadow-card"
            title={t('exportCsv')}
          >
            <Download size={14} aria-hidden="true" /><span>{t('exportCsv')}</span>
          </button>
          <button
            type="button" onClick={() => exportMasterSeatsExcel(filtered, exportLabels)} disabled={filtered.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-opacity disabled:opacity-40 disabled:cursor-not-allowed shadow-card"
            title={t('exportExcel')}
          >
            <FileSpreadsheet size={14} aria-hidden="true" /><span>{t('exportExcel')}</span>
          </button>
          <button
            type="button" onClick={() => printMasterSeatsRoster(filtered, branchLabel, { title: t('seatsTitle'), branchLabel: t('branch'), totalLabel: t('totalInventory'), headers: exportLabels.headers })} disabled={filtered.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-card"
            title={t('print')}
          >
            <Printer size={14} aria-hidden="true" /><span>{t('print')}</span>
          </button>
        </div>
      </div>

      <AdminSeatsManagementKpiGrid
        total={stats.total} working={stats.working} maintenance={stats.maintenance} broken={stats.broken}
        branchLabel={branchLabel}
        labels={{
          totalInventory: t('totalInventory'), workingDesks: t('workingDesks'),
          fullyOperational: t('fullyOperational'), maintenance: t('statusMaintenance'),
          scheduledRepairs: t('scheduledRepairs'), outOfOrder: t('outOfOrder'),
          defectiveBroken: t('defectiveBroken'),
        }}
      />

      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" strokeWidth={2} aria-hidden="true" />
          <input id="adm-seats-management-page-search-input" name="adm-seats-management-page-search-input"
            maxLength={100} type="text" aria-label={t('searchSeatsPlaceholder')}
            placeholder={t('searchSeatsPlaceholder')}
            className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 ps-10 text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60"
            value={searchInput} onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <div className="relative min-w-0 sm:w-56">
          <select id="adm-seats-management-page-status-filter" name="adm-seats-management-page-status-filter"
            aria-label={t('status')} data-testid="admin_seats-page-control-003"
            className="min-h-11 w-full appearance-none rounded-md border border-border bg-input px-3 py-2 pe-9 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60"
            value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'all' | SeatStatus)}
          >
            <option value="all">{t('allStatuses')}</option>
            {ADMIN_SEATS_MANAGEMENT_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-text-secondary" strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSeatsManagementErrorMessage(error, errorDict)}</span>
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            {t('retry')}
          </button>
        </div>
      )}

      {isPending && filtered.length === 0 ? (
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
        open={formOpen} editingSeat={editingSeat} branches={branches ?? []} shifts={shifts}
        defaultBranchId={!isAllBranches && selectedBranch ? selectedBranch.id : (branches?.[0]?.id ?? '')}
        isSubmitting={isUpdating} t={t}
        onClose={() => { setFormOpen(false); setEditingSeat(null); }}
        onSubmit={async ({ branchId, seatCode, zoneLabel, shiftId, status, maintenanceNote }) => {
          try {
            if (editingSeat) {
              const isOcc = editingSeat.status === 'Occupied' || Boolean(editingSeat.assignedTo && editingSeat.assignedTo !== '—' && editingSeat.assignedTo !== '-');
              await updateSeat(isOcc
                ? { seatId: editingSeat.id, zoneLabel: zoneLabel || null, maintenanceNote: maintenanceNote || null }
                : { seatId: editingSeat.id, seatCode, zoneLabel: zoneLabel || null, shiftId, status: mapUiStatusToBackend(status), maintenanceNote: maintenanceNote || null, ...(status !== editingSeat.status ? { lastMaintenanceDate: toLocalCalendarIsoDate() } : {}) });
            } else await createSeat({ branchId, seatCode, zoneLabel: zoneLabel || undefined, ...(shiftId ? { shiftId } : {}), status: mapUiStatusToBackend(status), maintenanceNote: maintenanceNote || undefined });
            setFormOpen(false);
            setEditingSeat(null);
          } catch { /* toast handled in hook */ }
        }}
      />
      <AdminSeatsManagementDeleteModal seat={confirmDeleteSeat} isUpdating={isUpdating} t={t} onCancel={() => setConfirmDeleteSeat(null)} onConfirm={async (target) => { try { await deleteSeat(target); setConfirmDeleteSeat(null); } catch { /* toast handled in hook */ } }} />
    </div>
  );
}
