'use client';

import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { getDistinctSeatOccupants } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixOccupants';
import { AlertTriangle } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface ManagerSeatsMatrixVacateConfirmCardProps {
  seat: SeatData;
  isVacating: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ManagerSeatsMatrixVacateConfirmCard({
  seat,
  isVacating,
  onCancel,
  onConfirm,
}: ManagerSeatsMatrixVacateConfirmCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    cardRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);
  const seatOccupants = getDistinctSeatOccupants(seat);
  const occupantSummary =
    seatOccupants.length > 0
      ? seatOccupants
          .map((occ) => `${occ.student}${occ.shifts.length > 0 ? ` (${occ.shifts.join(', ')})` : ''}`)
          .join(', ')
      : seat.student || 'the current occupant';

  return (
    <div
      ref={cardRef}
      role="alertdialog"
      aria-modal="false"
      aria-labelledby="seat-vacate-confirm-title"
      data-testid="manager-seat-vacate-confirm-dialog"
      className="p-3.5 rounded-xl border border-danger bg-danger-bg space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={18} className="text-danger-text shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <h4 id="seat-vacate-confirm-title" className="text-xs font-bold text-danger-text">
            Confirm vacate Seat {seat.id}?
          </h4>
          <p className="text-xs text-text-primary leading-relaxed">
            This will vacate {occupantSummary} and mark Seat {seat.id} as free.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          disabled={isVacating}
          data-testid="manager-seat-vacate-cancel-btn"
          className="min-h-11 px-3.5 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isVacating}
          data-testid="manager-seat-vacate-confirm-btn"
          className="min-h-11 px-3.5 rounded-xl bg-danger text-on-danger text-xs font-bold hover:opacity-90 cursor-pointer disabled:opacity-50"
          onClick={onConfirm}
        >
          {isVacating ? 'Vacating...' : 'Confirm Vacate'}
        </button>
      </div>
    </div>
  );
}
