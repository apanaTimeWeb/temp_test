'use client';

import { ManagerSeatsMatrixGridLegend } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_views/ManagerSeatsMatrixGridLegend';
import type { SeatData, SeatMatrixBranchShift } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { matchesSeatShift } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixSeatHelpers';
import { Armchair, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerSeatsMatrixGridViewProps {
  visibleGridSeats: SeatData[];
  isPending: boolean;
  freeCount: number;
  onSelectSeat: (seat: SeatData) => void;
  shiftLabel: (val?: string) => string;
  searchQuery?: string;
  shifts?: SeatMatrixBranchShift[];
  zoneFilter?: string;
}

export function ManagerSeatsMatrixGridView({
  visibleGridSeats,
  isPending,
  onSelectSeat,
  shiftLabel,
  searchQuery = '',
  shifts = [],
  zoneFilter = 'all',
}: ManagerSeatsMatrixGridViewProps) {
  const tManagerUi = useTranslations('manager.manager_seat_matrix.ui');
  const query = searchQuery.trim().toLowerCase();
  const distinctZones = Array.from(
    new Set(visibleGridSeats.map((s) => (s.wing ?? '').trim()).filter(Boolean)),
  );
  const gridHeading =
    zoneFilter !== 'all' && zoneFilter.trim()
      ? `${zoneFilter} Floor Plan`
      : distinctZones.length === 1
        ? `${distinctZones[0]} Floor Plan`
        : distinctZones.length > 1
          ? `All Zones Floor Plan (${distinctZones.length} Zones)`
          : tManagerUi('a_wing_floor_plan');

  const matchingSeats = query
    ? visibleGridSeats.filter(
        (s) =>
          s.id.toLowerCase().includes(query) ||
          (s.student && s.student.toLowerCase().includes(query)) ||
          (s.smartId && s.smartId.toLowerCase().includes(query)),
      )
    : [];

  return (
    <>
      <ManagerSeatsMatrixGridLegend />

      {query && (
        <div className="my-3 p-3 rounded-xl bg-primary-subtle border border-primary text-xs text-text-primary flex items-center justify-between">
          <span className="font-medium">
            Search active: Matched <strong className="font-bold">{matchingSeats.length}</strong> seat(s) for &quot;{searchQuery}&quot;
          </span>
          {matchingSeats.length > 0 && (
            <span className="text-xs text-text-secondary">
              Highlighting: {matchingSeats.map((s) => s.id).join(', ')}
            </span>
          )}
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 border-b border-border pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-text-primary flex items-center gap-2">
              <Armchair size={22} className="text-text-primary shrink-0" /> {gridHeading}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">Interactive Seat Allocation Grid</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-surface text-text-primary border border-border">
              {visibleGridSeats.length} {visibleGridSeats.length === 1 ? 'seat' : 'seats'}
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-success-bg text-success border border-success">
              {visibleGridSeats.filter((s) => s.status === 'free').length} Free
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-danger-bg text-danger border border-danger">
              {visibleGridSeats.filter((s) => s.status === 'occupied' || s.status === 'expiring').length} Booked
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-female-bg text-female-text border border-female-border">
              {visibleGridSeats.filter((s) => s.status === 'occupied' && s.studentGender === 'Female').length} Female
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-info-bg text-info-text border border-info">
              {visibleGridSeats.filter((s) => s.status === 'reserved').length} Reserved
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-danger-bg text-danger border border-danger">
              {visibleGridSeats.filter((s) => s.status === 'broken').length} Broken
            </span>
          </div>
        </div>

        {isPending ? (
          <div className="flex items-center justify-center py-20" role="status" aria-label={gridHeading}>
            <Loader2 size={28} className="text-text-primary motion-safe:animate-spin" aria-hidden="true" />
          </div>
        ) : visibleGridSeats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
            <Armchair size={36} className="text-text-secondary opacity-40" />
            <p className="text-sm font-semibold text-text-primary">No seats found matching active filters</p>
            <p className="text-xs text-text-secondary">Try adjusting your search query, shift, status, or gender filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2.5 sm:gap-3">
            {visibleGridSeats.map((seat) => {
              const isMatch =
                query &&
                (seat.id.toLowerCase().includes(query) ||
                  (seat.student && seat.student.toLowerCase().includes(query)) ||
                  (seat.smartId && seat.smartId.toLowerCase().includes(query)));
              const isDimmed = Boolean(query && !isMatch);

              return (
                <button
                  type="button"
                  key={seat.uuid || seat.id}
                  onClick={() => onSelectSeat(seat)}
                  className={`min-h-20 rounded-xl p-2 flex flex-col items-center justify-between text-xs font-semibold motion-safe:transition-all cursor-pointer relative group ${
                    isMatch
                      ? 'ring-2 ring-primary ring-offset-2 ring-offset-card shadow-xl scale-105 z-10'
                      : isDimmed
                        ? 'opacity-30'
                        : 'hover:scale-105 active:scale-95'
                  } ${
                    seat.status === 'free'
                      ? 'bg-surface border border-success text-success hover:bg-success-bg hover:border-success'
                      : seat.status === 'occupied' && seat.studentGender === 'Female'
                        ? 'bg-female-bg border-2 border-female-border text-female-text hover:opacity-90'
                        : seat.status === 'occupied'
                          ? 'bg-surface border border-danger text-danger hover:bg-danger-bg hover:border-danger'
                          : seat.status === 'expiring'
                            ? 'bg-surface border border-warning text-warning hover:bg-warning-bg hover:border-warning'
                            : seat.status === 'reserved'
                              ? 'bg-info-bg border border-info text-info-text hover:opacity-90'
                              : seat.status === 'broken'
                                ? 'bg-danger-bg border border-dashed border-danger text-danger hover:opacity-90'
                                : 'bg-floating border border-dashed border-border text-text-secondary opacity-60 hover:opacity-90'
                  }`}
                  title={
                    seat.student
                      ? `${seat.student} (${seat.smartId || '—'}) · ${shiftLabel(seat.shift)} · Expires: ${seat.expiry || '—'}`
                      : seat.status === 'reserved'
                        ? 'Reserved — Unavailable for Booking'
                        : seat.status === 'broken'
                          ? 'Broken / Needs Repair'
                          : seat.status === 'maintenance'
                            ? 'Under Maintenance'
                            : 'Seat Available for Booking'
                  }
                >
                  <span className="font-mono text-xs font-bold tracking-wider text-text-primary">{seat.id}</span>

                  {seat.student ? (
                    <span
                      className={`text-xs truncate max-w-full leading-none px-1 ${
                        seat.status === 'expiring'
                          ? 'text-warning font-bold'
                          : seat.status === 'occupied' && seat.studentGender === 'Female'
                            ? 'text-female-text font-semibold'
                            : 'text-text-secondary font-medium'
                      }`}
                    >
                      {seat.student.split(' ')[0]}
                    </span>
                  ) : seat.status === 'reserved' ? (
                    <span className="text-xs text-info-text font-semibold">Reserved</span>
                  ) : seat.status === 'broken' ? (
                    <span className="text-xs text-danger font-semibold">Broken</span>
                  ) : seat.status === 'maintenance' ? (
                    <span className="text-xs text-text-secondary italic">Maint.</span>
                  ) : seat.status === 'unknown' ? (
                    <span className="text-xs text-text-secondary italic">Unknown</span>
                  ) : (
                    <span className="text-xs text-success font-bold">Free</span>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-1 w-full pt-1 border-t border-border">
                    {shifts.length > 0 ? (
                      shifts.map((branchShift) => {
                        const letter = (branchShift.name.trim()[0] || '?').toUpperCase();
                        const isMaint = seat.status === 'maintenance' || seat.status === 'broken';
                        const isReserved = seat.status === 'reserved';
                        const isOccupiedSeat = seat.status === 'occupied' || seat.status === 'expiring';
                        const isBooked = isOccupiedSeat && matchesSeatShift(seat, branchShift.name);
                        const isExclusiveBlocked = isOccupiedSeat && !isBooked;
                        const titleTime =
                          branchShift.startTime && branchShift.endTime
                            ? `${branchShift.name} (${branchShift.startTime}–${branchShift.endTime})`
                            : branchShift.name;

                        return (
                          <span
                            key={branchShift.id}
                            title={
                              isMaint
                                ? `${titleTime}: Seat Unavailable`
                                : isReserved
                                  ? `${titleTime}: Reserved`
                                  : isBooked
                                    ? `${titleTime}: Booked (Occupied)`
                                    : isExclusiveBlocked
                                      ? `${titleTime}: Seat Occupied (Release first to reassign)`
                                      : `${titleTime}: Vacant (Available to book)`
                            }
                            className={`text-xs font-mono font-bold w-4 h-4 rounded flex items-center justify-center motion-safe:transition-all ${
                              isMaint
                                ? 'bg-surface text-text-secondary border border-border opacity-50'
                                : isReserved
                                  ? 'bg-info-bg text-info-text border border-info'
                                  : isBooked
                                    ? 'bg-danger text-on-danger'
                                    : isExclusiveBlocked
                                      ? 'bg-warning-bg text-warning-text border border-warning'
                                      : 'bg-success text-on-success'
                            }`}
                          >
                            {letter}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-xs font-medium text-text-secondary truncate max-w-full">
                        {seat.shift ? shiftLabel(seat.shift) : '—'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
