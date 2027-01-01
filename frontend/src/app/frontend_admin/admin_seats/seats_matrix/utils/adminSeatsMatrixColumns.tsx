// RESPONSIBILITY: Builds DataGrid column definitions for Admin Seat Matrix table view with multi-student shift pairing.
'use client';

import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { getAdminSeatOccupants } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/adminSeatsMatrixOccupants';
import type { DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { Building2 } from 'lucide-react';

/** Creates table columns displaying all distinct students paired with their exact shift(s) on shared seats. */
export function buildAdminSeatMatrixTableColumns(
  onSelectSeat: (seat: AdminSeatMatrixSeatMatrixViewModel) => void,
): readonly DataGridColumn<AdminSeatMatrixSeatMatrixViewModel>[] {
  return [
    {
      field: 'id',
      headerName: 'SEAT',
      minWidth: 130,
      sortable: true,
      cellRenderer: ({ data }) => {
        const occCount = getAdminSeatOccupants(data).length;
        return (
          <div className="inline-flex items-center gap-1.5">
            <span className="font-mono font-bold text-primary-text">S-{data.id}</span>
            {occCount > 1 && (
              <span
                data-testid={`admin_seat_matrix-table-shared-${data.id}`}
                className="rounded-full border border-border-focus bg-primary-subtle px-1.5 py-0.5 text-xs font-bold text-primary-text whitespace-nowrap"
              >
                {occCount} Students
              </span>
            )}
          </div>
        );
      },
    },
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
      minWidth: 180,
      sortable: true,
      cellRenderer: ({ data }) => {
        const occs = getAdminSeatOccupants(data);
        if (occs.length === 0) return <span className="font-semibold text-text-primary">—</span>;
        return (
          <div className="space-y-0.5 py-0.5">
            {occs.map((occ) => (
              <div key={occ.key} className="font-semibold text-text-primary leading-tight truncate">{occ.student}</div>
            ))}
          </div>
        );
      },
    },
    {
      field: 'smartId',
      headerName: 'SMART ID',
      minWidth: 130,
      sortable: true,
      cellRenderer: ({ data }) => {
        const occs = getAdminSeatOccupants(data);
        if (occs.length === 0) return <span className="font-mono text-xs text-text-secondary">—</span>;
        return (
          <div className="space-y-0.5 py-0.5">
            {occs.map((occ) => (
              <div key={occ.key} className="font-mono text-xs text-text-secondary leading-tight truncate">{occ.smartId || '—'}</div>
            ))}
          </div>
        );
      },
    },
    {
      field: 'shift',
      headerName: 'SHIFT',
      minWidth: 160,
      sortable: true,
      cellRenderer: ({ data }) => {
        const occs = getAdminSeatOccupants(data);
        if (occs.length > 0) {
          return (
            <div className="flex flex-col gap-0.5 py-0.5">
              {occs.map((occ) => (
                <span key={occ.key} className="inline-flex w-fit rounded-lg border border-border-focus bg-primary-subtle px-2 py-0.5 text-xs font-semibold text-primary-text leading-tight">
                  {occ.shifts.join(' + ') || '—'}
                </span>
              ))}
            </div>
          );
        }
        return data.shift ? (
          <span className="inline-flex rounded-lg border border-border-focus bg-primary-subtle px-2 py-0.5 text-xs font-semibold text-primary-text">{data.shift}</span>
        ) : <span className="text-text-secondary">—</span>;
      },
    },
    { field: 'plan', headerName: 'PLAN', minWidth: 160, sortable: true, cellRenderer: ({ data }) => <span className="text-xs text-text-secondary truncate">{data.plan || '—'}</span> },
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
  ];
}
