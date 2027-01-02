'use client';
// RESPONSIBILITY: Render live PostgreSQL seat allocation history in the seat detail modal (zero hardcoded entries).

import { fetchManagerSeatHistory } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.api';
import {
  MANAGER_SEATS_MATRIX_QUERY_KEYS,
  type SeatMatrixQueryScope,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/api/manager_seats_matrix.query_keys';
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useMemo } from 'react';

interface ManagerSeatsMatrixModalHistoryTabProps {
  selectedSeat: SeatData;
  onBack: () => void;
}

export function ManagerSeatsMatrixModalHistoryTab({
  selectedSeat,
  onBack,
}: ManagerSeatsMatrixModalHistoryTabProps) {
  const seatUuid = selectedSeat.uuid;
  const session = useMemo<SeatMatrixQueryScope>(() => {
    const user = getCurrentUser('manager');
    return {
      libraryId: user?.libraryId ?? undefined,
      branchId: user?.branchId ?? undefined,
      userId: user?.id ?? undefined,
    };
  }, []);
  const historyQuery = useQuery({
    queryKey: MANAGER_SEATS_MATRIX_QUERY_KEYS.seatHistoryBySeat(seatUuid ?? selectedSeat.id, session),
    queryFn: () => fetchManagerSeatHistory(seatUuid as string),
    enabled: Boolean(seatUuid),
    staleTime: 30_000,
  });

  const isOccupied = selectedSeat.status === 'occupied' || selectedSeat.status === 'expiring';
  const statusLabel = selectedSeat.status === 'free'
    ? 'Available'
    : selectedSeat.status === 'maintenance'
      ? 'Maintenance'
      : selectedSeat.status === 'expiring'
        ? 'Expiring'
        : 'Occupied';
  const badgeClass = selectedSeat.status === 'free'
    ? 'bg-success-bg text-success-text border-success'
    : selectedSeat.status === 'maintenance'
      ? 'bg-surface text-text-secondary border-border'
      : selectedSeat.status === 'expiring'
        ? 'bg-warning-bg text-warning-text border-warning'
        : 'bg-danger-bg text-danger-text border-danger';

  const entries = historyQuery.data ?? [];

  return (
    <div className="space-y-4">
      <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">Seat Log &amp; Allocation History</h3>
      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1 text-xs">
        <div className="p-3 rounded-xl bg-surface border border-border">
          <div className="flex items-center justify-between font-semibold text-text-primary mb-1 gap-2">
            <span>Current Allotment</span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full border font-mono ${badgeClass}`}>
              {statusLabel}
            </span>
          </div>
          <p className="text-text-secondary">
            Student: <strong className="text-text-primary">{isOccupied ? (selectedSeat.student || 'Occupied (Unnamed)') : 'None (Seat Free)'}</strong>
          </p>
          <p className="text-text-secondary mt-0.5">
            Shift: {selectedSeat.shift || '—'} · Expiry: {selectedSeat.expiry || '—'}
          </p>
        </div>

        {historyQuery.isPending && seatUuid && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-surface border border-border text-text-secondary">
            <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
            <span>Loading allocation history…</span>
          </div>
        )}

        {historyQuery.isError && (
          <p className="p-3 rounded-xl bg-danger-bg border border-danger text-danger-text" role="alert">
            Unable to load seat allocation history from server.
          </p>
        )}

        {!historyQuery.isPending && !historyQuery.isError && entries.length === 0 && (
          <p className="p-3 rounded-xl bg-surface border border-border text-text-secondary italic">
            No historical allocation records found for this seat yet.
          </p>
        )}

        {entries.map((entry) => (
          <div key={entry.id} className="p-3 rounded-xl bg-surface border border-border">
            <div className="flex items-center justify-between font-semibold text-text-primary mb-1 gap-2">
              <span className="truncate">{entry.studentName || 'Unknown Student'}</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-surface-highlight text-text-secondary border border-border font-mono shrink-0">
                {entry.status || 'RECORDED'}
              </span>
            </div>
            <p className="text-text-secondary">
              {entry.shiftName || '—'}{entry.smartId ? ` (${entry.smartId})` : ''} · {entry.reason || 'Allocation'}
            </p>
            <p className="text-text-secondary mt-0.5 font-mono">
              {entry.occupiedFrom || '—'} → {entry.occupiedTill || 'Present'}{entry.durationDays > 0 ? ` (${entry.durationDays}d)` : ''}
            </p>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onBack}
        className="w-full min-h-11 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
      >
        Back to Actions
      </button>
    </div>
  );
}
