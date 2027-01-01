'use client';
// RESPONSIBILITY: Dynamic branch shift sharing roster for a seat using live DB shifts and case-insensitive matching.

import type {
  SeatData,
  SeatMatrixBranchShift,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import {
  findShiftAllocationForShift,
  getDistinctSeatOccupants,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixOccupants';
import { formatTime12h } from '@/lib/format_time_12h';
import { Layers } from 'lucide-react';

interface ManagerSeatsMatrixShiftRosterProps {
  selectedSeat: SeatData;
  shifts?: SeatMatrixBranchShift[];
}

/** Renders the configured branch shift availability breakdown for a seat. */
export function ManagerSeatsMatrixShiftRoster({
  selectedSeat,
  shifts = [],
}: ManagerSeatsMatrixShiftRosterProps) {
  const shiftItems = shifts.length > 0
    ? shifts
    : selectedSeat.shift
      ? [{ id: 'current', name: selectedSeat.shift, startTime: '', endTime: '', capacity: 0, active: true }]
      : [];

  const getShiftStatus = (shiftName: string) => {
    const normalized = shiftName.trim().toLowerCase();
    const allocEntries = Object.entries(selectedSeat.shiftAllocations ?? {});
    const allocEntry = findShiftAllocationForShift(selectedSeat, shiftName);
    if (allocEntry?.[1]) {
      const isInheritedFullDay = allocEntry[0].trim().toLowerCase() !== normalized;
      return {
        tone: 'booked' as const,
        label: isInheritedFullDay
          ? `${allocEntry[1].student || 'Occupied'} (Full Day)`
          : allocEntry[1].student || 'Occupied',
      };
    }
    const isUnavailable =
      selectedSeat.status === 'maintenance' ||
      selectedSeat.status === 'broken' ||
      selectedSeat.status === 'reserved';
    if (isUnavailable) {
      return {
        tone: 'unavailable' as const,
        label: 'Unavailable',
      };
    }
    if (allocEntries.length === 0) {
      const seatTokens = (selectedSeat.shift ?? '')
        .split('+')
        .map((p) => p.replace(/\(.*\)/, '').trim().toLowerCase())
        .filter(Boolean);
      const isOccupiedStatus = selectedSeat.status === 'occupied' || selectedSeat.status === 'expiring';
      if (isOccupiedStatus && seatTokens.some((t) => t === normalized || /\bfull[\s_-]*day\b/i.test(t))) {
        return {
          tone: 'booked' as const,
          label: selectedSeat.student || 'Occupied',
        };
      }
    }
    return {
      tone: 'free' as const,
      label: 'Available for Booking',
    };
  };

  const distinctOccupants = getDistinctSeatOccupants(selectedSeat);

  return (
    <div className="p-3.5 rounded-xl bg-card border border-border space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
          <Layers size={13} className="text-text-primary" aria-hidden="true" />
          <span>Shift Sharing Roster (Seat {selectedSeat.id})</span>
        </span>
        <span className="text-xs font-semibold text-success">
          {distinctOccupants.length > 1
            ? `${distinctOccupants.length} Students · ${shiftItems.length} Shifts`
            : shiftItems.length > 0
              ? `${shiftItems.length} Configured`
              : 'No Shifts'}
        </span>
      </div>
      {shiftItems.length === 0 ? (
        <p className="text-xs text-text-secondary italic py-2">No branch shifts configured yet.</p>
      ) : (
        <div className="space-y-1.5 text-xs">
          {shiftItems.map((sh) => {
            const slot = getShiftStatus(sh.name);
            const timeRange = sh.startTime && sh.endTime ? ` (${formatTime12h(sh.startTime)} – ${formatTime12h(sh.endTime)})` : '';
            const badgeClass =
              slot.tone === 'booked'
                ? 'bg-danger-bg text-danger-text border border-danger'
                : slot.tone === 'unavailable'
                  ? 'bg-surface text-text-secondary border border-border'
                  : 'bg-success-bg text-success-text border border-success';
            return (
              <div key={sh.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-surface border border-border">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-text-primary truncate">{sh.name}{timeRange}</span>
                </div>
                <span
                  className={`font-mono text-xs px-2 py-0.5 rounded font-semibold shrink-0 ${badgeClass}`}
                >
                  {slot.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
