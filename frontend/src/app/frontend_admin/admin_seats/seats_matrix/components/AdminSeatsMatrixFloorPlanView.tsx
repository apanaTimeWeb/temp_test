'use client';

import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { DataGrid, type DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { Armchair, Building2, Clock, User, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

const LEGEND_ITEMS = [
  { dotCls: 'bg-success-text', key: 'legendAvailableFree', fallback: 'Available Free' },
  { dotCls: 'bg-danger-text', key: 'statusOccupied', fallback: 'Occupied' },
  { dotCls: 'bg-warning-text', key: 'legendExpiring7d', fallback: 'Expiring ≤7d' },
  { dotCls: 'bg-danger-text ring-2 ring-danger', key: 'expired', fallback: 'Expired' },
  { dotCls: 'bg-text-secondary border border-border', key: 'statusMaintenance', fallback: 'Maintenance' },
] as const;

export function computeSeatShiftOccupancy(seat: AdminSeatMatrixSeatMatrixViewModel) {
  if (seat.status === 'free' || seat.status === 'maintenance' || !seat.student || !seat.shift) {
    return { morning: false, afternoon: false, evening: false, night: false };
  }
  const shiftStr = seat.shift.trim().toLowerCase();
  if (shiftStr.includes('full')) {
    return { morning: true, afternoon: true, evening: true, night: true };
  }
  return {
    morning: shiftStr.includes('morning'),
    afternoon: shiftStr.includes('afternoon'),
    evening: shiftStr.includes('evening'),
    night: shiftStr.includes('night'),
  };
}

interface AdminSeatsMatrixFloorPlanViewProps {
  viewMode: 'grid' | 'table';
  isPending: boolean;
  visible: readonly AdminSeatMatrixSeatMatrixViewModel[];
  activeBranchFilter: string;
  onSelectSeat: (seat: AdminSeatMatrixSeatMatrixViewModel) => void;
}

export function AdminSeatsMatrixFloorPlanView({
  viewMode,
  isPending,
  visible,
  activeBranchFilter,
  onSelectSeat,
}: AdminSeatsMatrixFloorPlanViewProps) {
  const t = useTranslations('ADMIN_SEAT_MATRIX');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0])
      ? t(key as Parameters<typeof t>[0], values)
      : fallback;

  const tableColumns = useMemo<readonly DataGridColumn<AdminSeatMatrixSeatMatrixViewModel>[]>(() => [
    { field: 'id', headerName: 'SEAT', minWidth: 100, sortable: true, cellRenderer: ({ data }) => <span className="font-mono font-bold text-primary-text">S-{data.id}</span> },
    { field: 'zoneLabel', headerName: 'ZONE', minWidth: 110, sortable: true, cellRenderer: ({ data }) => <span className="text-xs font-medium text-text-secondary truncate">{data.zoneLabel || '—'}</span> },
    {
      field: 'branchName',
      headerName: 'BRANCH',
      minWidth: 160,
      sortable: true,
      cellRenderer: ({ data }) => (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
          <Building2 size={11} aria-hidden="true" /> {data.branchName || '—'}
        </span>
      ),
    },
    {
      field: 'status',
      headerName: 'STATUS',
      minWidth: 120,
      sortable: true,
      cellRenderer: ({ data }) => {
        const s = data.status;
        const isBroken = data.hardwareStatus === 'BROKEN';
        const cls = s === 'free'
          ? 'border-success bg-success-bg text-success-text'
          : s === 'occupied' || s === 'expired' || isBroken
            ? 'border-danger bg-danger-bg text-danger-text'
            : s === 'expiring'
              ? 'border-warning bg-warning-bg text-warning-text'
              : 'border-border bg-surface-highlight text-text-secondary';
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase ${cls}`}>
            <span className="size-1.5 rounded-full bg-current" />
            {isBroken ? 'broken' : s}
          </span>
        );
      },
    },
    {
      field: 'student',
      headerName: 'STUDENT',
      minWidth: 160,
      sortable: true,
      cellRenderer: ({ data }) => <span className="font-semibold text-text-primary">{data.student || '—'}</span>,
    },
    {
      field: 'smartId',
      headerName: 'SMART ID',
      minWidth: 130,
      sortable: true,
      cellRenderer: ({ data }) => <span className="font-mono text-xs text-text-secondary">{data.smartId || '—'}</span>,
    },
    {
      field: 'shift',
      headerName: 'SHIFT',
      minWidth: 130,
      sortable: true,
      cellRenderer: ({ data }) =>
        data.shift ? (
          <span className="inline-flex rounded-lg border border-border-focus bg-primary-subtle px-2 py-0.5 text-xs font-semibold text-primary-text">
            {data.shift}
          </span>
        ) : (
          <span className="text-text-secondary">—</span>
        ),
    },
    { field: 'plan', headerName: 'PLAN', minWidth: 180, sortable: true, cellRenderer: ({ data }) => <span className="text-xs text-text-secondary truncate">{data.plan || '—'}</span> },
    { field: 'locker', headerName: 'LOCKER', minWidth: 100, sortable: true, cellRenderer: ({ data }) => <span className="font-mono text-xs text-text-secondary">{data.locker || '—'}</span> },
    { field: 'expiry', headerName: 'EXPIRES', minWidth: 120, sortable: true, cellRenderer: ({ data }) => <span className="text-xs text-text-secondary">{data.expiry || '—'}</span> },
    {
      headerName: 'ACTIONS',
      minWidth: 110,
      sortable: false,
      cellRenderer: ({ data }) => (
        <button
          type="button"
          data-testid={`admin_seat_matrix-manage-${data.id}`}
          onClick={(e) => {
            e.stopPropagation();
            onSelectSeat(data);
          }}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border-focus bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity"
        >
          Manage
        </button>
      ),
    },
  ], [onSelectSeat]);

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 text-xs">
        <div className="flex flex-wrap items-center gap-5">
          <span className="font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
            <Armchair size={14} className="text-primary-text" aria-hidden="true" /> {tOr('deskStatusLabel', 'Desk Status:')}
          </span>
          {LEGEND_ITEMS.map((item) => (
            <div key={item.key} className="inline-flex items-center gap-2">
              <span className={`size-3 rounded-full shrink-0 ${item.dotCls}`} aria-hidden="true" />
              <span className="font-medium text-text-primary">{tOr(item.key, item.fallback)}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-surface-highlight border border-border text-xs">
          <Clock size={12} className="text-primary-text shrink-0" aria-hidden="true" />
          <span className="font-semibold text-text-secondary">{tOr('shiftIndicatorLabel', 'Shift:')}</span>
          <span className="text-text-primary">{tOr('shiftIndicatorValue', 'Assigned shift shown per desk')}</span>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <Armchair size={17} className="text-primary-text" aria-hidden="true" />
              {activeBranchFilter === 'All Branches'
                ? tOr('networkFloorPlanTitle', 'Library Network Floor Plan')
                : tOr('branchFloorPlanTitle', `${activeBranchFilter} Floor Plan`, { branch: activeBranchFilter })}
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-success-text font-semibold">{tOr('freeCountBadge', `${visible.filter((s) => s.status === 'free').length} Free`, { count: visible.filter((s) => s.status === 'free').length })}</span>
              <span className="text-text-secondary">•</span>
              <span className="text-danger-text font-semibold">{tOr('occupiedCountBadge', `${visible.filter((s) => s.status === 'occupied' || s.status === 'expiring' || s.status === 'expired').length} Occupied`, { count: visible.filter((s) => s.status === 'occupied' || s.status === 'expiring' || s.status === 'expired').length })}</span>
            </div>
          </div>

          {isPending ? (
            <div className="py-16 text-center text-text-secondary" role="status">{t('loadingSeatMatrix')}</div>
          ) : visible.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Armchair size={36} className="mx-auto text-text-secondary" aria-hidden="true" />
              <p className="text-sm font-semibold text-text-primary">{tOr('emptyDesksTitle', 'No desks found matching active filters')}</p>
              <p className="text-xs text-text-secondary">{tOr('emptyDesksHint', 'Try adjusting your search query, shift, or branch selector.')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3">
              {visible.map((seat) => {
                const isFree = seat.status === 'free';
                const isOccupied = seat.status === 'occupied';
                const isExpired = seat.status === 'expired';
                const isExpiring = seat.status === 'expiring';
                const isMaint = seat.status === 'maintenance';
                const isBroken = seat.hardwareStatus === 'BROKEN';

                const cardBorderBg = isFree
                  ? 'border-success bg-success-bg text-success-text hover:border-border-focus motion-safe:hover:scale-[1.03]'
                  : isOccupied || isExpired || isBroken
                    ? 'border-danger bg-danger-bg text-danger-text hover:border-border-focus motion-safe:hover:scale-[1.03]'
                    : isExpiring
                      ? 'border-warning bg-warning-bg text-warning-text hover:border-border-focus motion-safe:hover:scale-[1.03]'
                      : 'border-border bg-surface-highlight text-text-secondary border-dashed motion-safe:hover:scale-[1.02]';

                const statusBadge = isFree
                  ? 'border-success bg-card text-success-text'
                  : isOccupied || isExpired || isBroken
                    ? 'border-danger bg-card text-danger-text'
                    : isExpiring
                      ? 'border-warning bg-card text-warning-text'
                      : 'border-border bg-card text-text-secondary';

                return (
                  <button
                    key={seat.uuid ?? seat.id}
                    type="button"
                    data-testid={`admin_seat_matrix-seat-${seat.id}`}
                    onClick={() => onSelectSeat(seat)}
                    className={`group relative flex min-w-0 flex-col justify-between rounded-xl border p-2.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-transform motion-safe:duration-200 cursor-pointer shadow-card min-h-28 text-start ${cardBorderBg}`}
                    title={seat.student ? `${seat.student}${seat.smartId ? ` (${seat.smartId})` : ''} · ${seat.shift || '—'} · Expires: ${seat.expiry || '—'}` : isBroken ? 'Broken' : isMaint ? 'Under Maintenance' : `Seat S-${seat.id} Available for Allocation`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 w-full min-w-0">
                      <span className="font-mono text-xs font-bold tracking-wider text-text-primary truncate">S-{seat.id}</span>
                      <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs font-bold uppercase ${statusBadge}`}>
                        <span className="size-1 rounded-full bg-current" aria-hidden="true" />
                        {isBroken ? 'Broken' : seat.status === 'maintenance' ? 'Maint' : seat.status}
                      </span>
                    </div>

                    <div className="my-1 w-full truncate">
                      {seat.student ? (
                        <div className="flex items-center gap-1 text-xs font-semibold text-text-primary">
                          <User size={11} className="text-primary-text shrink-0" aria-hidden="true" />
                          <span className="truncate">{seat.student}</span>
                        </div>
                      ) : isMaint ? (
                        <div className="flex items-center gap-1 text-xs text-text-secondary font-normal">
                          <Wrench size={10} className={isBroken ? 'text-danger-text' : 'text-warning-text'} aria-hidden="true" />
                          <span>{isBroken ? tOr('seatBrokenLabel', 'Broken') : tOr('seatOutOfOrder', 'Out of Order')}</span>
                        </div>
                      ) : (
                        <div className="text-xs text-success-text font-bold flex items-center gap-1">
                          <span>{tOr('seatAllocateAction', '+ Allocate')}</span>
                        </div>
                      )}
                      <div className="text-xs text-text-secondary truncate mt-0.5">{seat.branchName || '—'}</div>
                    </div>

                    <div className="flex items-center w-full pt-1.5 border-t border-border text-xs">
                      {seat.shift && !isFree && !isMaint ? (
                        <span
                          title={`Assigned shift: ${seat.shift}`}
                          className="inline-flex w-full items-center gap-1 rounded border border-border-focus bg-primary-subtle px-1.5 py-0.5 font-semibold text-primary-text truncate"
                        >
                          <Clock size={10} className="shrink-0" aria-hidden="true" />
                          <span className="truncate">{seat.shift}</span>
                        </span>
                      ) : isFree ? (
                        <span className="inline-flex w-full items-center justify-center rounded border border-success bg-card px-1.5 py-0.5 font-medium text-success-text truncate">
                          {tOr('seatAvailableLabel', 'Available')}
                        </span>
                      ) : isMaint ? (
                        <span className={`inline-flex w-full items-center justify-center rounded border bg-card px-1.5 py-0.5 font-medium truncate ${isBroken ? 'border-danger text-danger-text' : 'border-border text-text-secondary'}`}>
                          {isBroken ? tOr('seatBrokenLabel', 'Broken') : tOr('seatOutOfOrder', 'Out of Order')}
                        </span>
                      ) : (
                        <span className="inline-flex w-full items-center justify-center rounded border border-border bg-card px-1.5 py-0.5 font-medium text-text-secondary truncate">
                          {tOr('shiftUnassigned', 'Shift unassigned')}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
          <div className="overflow-hidden rounded-xl border border-border bg-surface-highlight">
            <DataGrid rowData={visible} columnDefs={tableColumns} pagination pageSize={25} onRowClicked={onSelectSeat} emptyMessage="No desks found matching active criteria" />
          </div>
        </div>
      )}
    </>
  );
}
