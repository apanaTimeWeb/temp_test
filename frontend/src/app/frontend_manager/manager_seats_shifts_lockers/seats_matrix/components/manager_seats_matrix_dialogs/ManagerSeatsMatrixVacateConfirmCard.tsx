'use client';

import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { getDistinctSeatOccupants } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixOccupants';
import { AlertTriangle } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface ManagerSeatsMatrixVacateConfirmCardProps {
  seat: SeatData;
  variant?: 'vacate' | 'maintenance';
  isVacating: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ManagerSeatsMatrixVacateConfirmCard({
  seat,
  variant = 'vacate',
  isVacating,
  onCancel,
  onConfirm,
}: ManagerSeatsMatrixVacateConfirmCardProps) {
  const isMaintenance = variant === 'maintenance';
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
      aria-labelledby={isMaintenance ? 'seat-maintenance-confirm-title' : 'seat-vacate-confirm-title'}
      data-testid={isMaintenance ? 'manager-seat-maintenance-confirm-dialog' : 'manager-seat-vacate-confirm-dialog'}
      className={`p-3.5 rounded-xl border space-y-3 ${isMaintenance ? 'border-warning bg-warning-bg' : 'border-danger bg-danger-bg'}`}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={18} className={`shrink-0 mt-0.5 ${isMaintenance ? 'text-warning-text' : 'text-danger-text'}`} aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <h4 id={isMaintenance ? 'seat-maintenance-confirm-title' : 'seat-vacate-confirm-title'} className={`text-xs font-bold ${isMaintenance ? 'text-warning-text' : 'text-danger-text'}`}>
            {isMaintenance ? `Mark occupied Seat ${seat.id} as maintenance?` : `Confirm vacate Seat ${seat.id}?`}
          </h4>
          <p className="text-xs text-text-primary leading-relaxed">
            {isMaintenance
              ? `Seat ${seat.id} is currently assigned to ${occupantSummary}. Marking it under maintenance will affect active occupant(s).`
              : `This will vacate ${occupantSummary} and mark Seat ${seat.id} as free.`}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          disabled={isVacating}
          data-testid={isMaintenance ? 'manager-seat-maintenance-cancel-btn' : 'manager-seat-vacate-cancel-btn'}
          className="min-h-11 px-3.5 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isVacating}
          data-testid={isMaintenance ? 'manager-seat-maintenance-confirm-btn' : 'manager-seat-vacate-confirm-btn'}
          className={`min-h-11 px-3.5 rounded-xl text-xs font-bold hover:opacity-90 cursor-pointer disabled:opacity-50 ${isMaintenance ? 'bg-warning text-on-warning' : 'bg-danger text-on-danger'}`}
          onClick={onConfirm}
        >
          {isVacating ? (isMaintenance ? 'Updating...' : 'Vacating...') : (isMaintenance ? 'Confirm Maintenance' : 'Confirm Vacate')}
        </button>
      </div>
    </div>
  );
}
