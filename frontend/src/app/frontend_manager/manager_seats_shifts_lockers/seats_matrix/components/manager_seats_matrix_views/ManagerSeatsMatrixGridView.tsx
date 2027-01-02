'use client';

import { ManagerSeatsMatrixGridLegend } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_views/ManagerSeatsMatrixGridLegend';
import { buildShiftLedCodeMap } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixShiftCodes';
import type { SeatData, SeatMatrixBranchShift } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import {
  findShiftAllocationForShift,
  getDistinctSeatOccupants,
  seatMatchesSearchQuery,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixOccupants';
import { isSeatBookedForShift } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixSeatHelpers';
import { formatTime12h } from '@/lib/format_time_12h';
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
  const shiftLedCodes = buildShiftLedCodeMap(shifts);
  const query = searchQuery.trim().toLowerCase();
  const distinctZones = Array.from(
    new Set(visibleGridSeats.map((s) => (s.wing ?? '').trim()).filter(Boolean)),
  );
  const gridHeading =
    zoneFilter !== 'all' && zoneFilter.trim()
      ? tManagerUi('grid_heading_zone', { zone: zoneFilter })
      : distinctZones.length === 1
        ? tManagerUi('grid_heading_zone', { zone: distinctZones[0] })
        : distinctZones.length > 1
          ? tManagerUi('grid_heading_all_zones', { count: distinctZones.length })
          : tManagerUi('grid_heading_default');

  const matchingSeats = query
    ? visibleGridSeats.filter((s) => seatMatchesSearchQuery(s, query))
    : [];

  return (
    <>
      <ManagerSeatsMatrixGridLegend shifts={shifts} />

      {query && (
        <div className="my-3 p-3 rounded-xl bg-primary-subtle border border-primary text-xs text-text-primary flex items-center justify-between">
          <span className="font-medium">
            {tManagerUi('grid_search_matched', { count: matchingSeats.length, query: searchQuery })}
          </span>
          {matchingSeats.length > 0 && (
            <span className="text-xs text-text-secondary">
              {tManagerUi('grid_search_highlighting', { seats: matchingSeats.map((s) => s.id).join(', ') })}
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
            <p className="text-xs text-text-secondary mt-0.5">{tManagerUi('grid_subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-surface text-text-primary border border-border">
              {visibleGridSeats.length === 1 ? tManagerUi('grid_seat_one', { count: visibleGridSeats.length }) : tManagerUi('grid_seat_many', { count: visibleGridSeats.length })}
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-success-bg text-success-text border border-success">
              {tManagerUi('grid_count_free', { count: visibleGridSeats.filter((s) => s.status === 'free').length })}
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-danger-bg text-danger-text border border-danger">
              {tManagerUi('grid_count_booked', { count: visibleGridSeats.filter((s) => s.status === 'occupied' || s.status === 'expiring').length })}
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-female-bg text-female-text border border-female-border">
              {tManagerUi('grid_count_female', { count: visibleGridSeats.filter((s) => s.status === 'occupied' && s.studentGender === 'Female').length })}
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-info-bg text-info-text border border-info">
              {tManagerUi('grid_count_reserved', { count: visibleGridSeats.filter((s) => s.status === 'reserved').length })}
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-danger-bg text-danger-text border border-danger">
              {tManagerUi('grid_count_broken', { count: visibleGridSeats.filter((s) => s.status === 'broken').length })}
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
            <p className="text-sm font-semibold text-text-primary">{tManagerUi('grid_empty_title')}</p>
            <p className="text-xs text-text-secondary">{tManagerUi('grid_empty_subtitle')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2.5 sm:gap-3">
            {Array.from(new Map(visibleGridSeats.map((s) => [s.uuid || s.id, s])).values()).map((seat, idx) => {
              const isMatch = query ? seatMatchesSearchQuery(seat, query) : false;
              const isDimmed = Boolean(query && !isMatch);
              const occupants = getDistinctSeatOccupants(seat);
              const extraOccupantCount = Math.max(0, occupants.length - 1);
              const tooltipText = occupants.length > 1
                ? occupants
                    .map((occ) => `${occ.student}${occ.smartId ? ` (${occ.smartId})` : ''} · ${occ.shifts.map((sh) => shiftLabel(sh)).join(' + ') || '—'}`)
                    .join(' | ')
                : seat.student
                  ? `${seat.student} (${seat.smartId || '—'}) · ${shiftLabel(seat.shift)} · Expires: ${seat.expiry || '—'}`
                  : seat.status === 'reserved'
                    ? tManagerUi('grid_title_reserved')
                    : seat.status === 'broken'
                      ? tManagerUi('grid_title_broken')
                      : seat.status === 'maintenance'
                        ? tManagerUi('grid_title_maintenance')
                        : tManagerUi('grid_title_available');

              return (
                <button
                  type="button"
                  key={`${seat.uuid || seat.id}-${seat.shiftId || seat.shift || ''}-${seat.smartId || idx}`}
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
                                ? 'bg-danger-bg border border-dashed border-danger text-danger-text hover:opacity-90'
                                : 'bg-floating border border-dashed border-border text-text-secondary opacity-60 hover:opacity-90'
                  }`}
                  title={tooltipText}
                >
                  <div className="flex items-center justify-center gap-1 w-full min-w-0">
                    <span className="font-mono text-xs font-bold tracking-wider text-text-primary">{seat.id}</span>
                    {extraOccupantCount > 0 && (
                      <span
                        data-testid={`manager_seats_matrix-shared-badge-${seat.id}`}
                        className="rounded-full bg-primary-subtle border border-border-focus px-1 text-xs font-bold leading-tight text-primary-text shrink-0"
                        title={`${occupants.length} students share this seat across shifts`}
                      >
                        +{extraOccupantCount}
                      </span>
                    )}
                  </div>

                  {seat.student ? (
                    <span
                      className={`text-xs truncate max-w-full leading-none px-1 ${
                        seat.status === 'expiring'
                          ? 'text-warning-text font-bold'
                          : seat.status === 'occupied' && seat.studentGender === 'Female'
                            ? 'text-female-text font-semibold'
                            : 'text-text-secondary font-medium'
                      }`}
                    >
                      {seat.student.split(' ')[0]}
                      {extraOccupantCount > 0 ? ` +${extraOccupantCount}` : ''}
                    </span>
                  ) : seat.status === 'reserved' ? (
                    <span className="text-xs text-info-text font-semibold">{tManagerUi('grid_badge_reserved')}</span>
                  ) : seat.status === 'broken' ? (
                    <span className="text-xs text-danger-text font-semibold">{tManagerUi('grid_badge_broken')}</span>
                  ) : seat.status === 'maintenance' ? (
                    <span className="text-xs text-text-secondary italic">{tManagerUi('grid_badge_maint')}</span>
                  ) : seat.status === 'unknown' ? (
                    <span className="text-xs text-text-secondary italic">{tManagerUi('grid_badge_unknown')}</span>
                  ) : (
                    <span className="text-xs text-success-text font-bold">{tManagerUi('grid_badge_free')}</span>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-1 w-full pt-1 border-t border-border">
                    {shifts.length > 0 ? (
                      shifts.map((branchShift) => {
                        const letter = shiftLedCodes.get(branchShift.id || branchShift.name) ?? ((branchShift.name.trim()[0] || '?').toUpperCase());
                        const isMaint = seat.status === 'maintenance' || seat.status === 'broken';
                        const isReserved = seat.status === 'reserved';
                        const titleTime =
                          branchShift.startTime && branchShift.endTime
                            ? `${branchShift.name} (${formatTime12h(branchShift.startTime)}–${formatTime12h(branchShift.endTime)})`
                            : branchShift.name;
                        const isOccupiedSeat = seat.status === 'occupied' || seat.status === 'expiring';
                        const isBooked = isOccupiedSeat && isSeatBookedForShift(seat, branchShift.name);
                        const isExclusiveBlocked = false;
                        const occupantEntry = findShiftAllocationForShift(seat, branchShift.name)?.[1];
                        const chipTitle = isMaint
                          ? tManagerUi('grid_shift_unavailable', { time: titleTime })
                          : isReserved
                            ? tManagerUi('grid_shift_reserved', { time: titleTime })
                            : isBooked
                              ? `${titleTime}${occupantEntry?.student ? ` — ${occupantEntry.student}` : ''}`
                              : tManagerUi('grid_shift_vacant', { time: titleTime });
                        return (
                          <span
                            key={branchShift.id}
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              const focused: SeatData = occupantEntry
                                ? { ...seat, student: occupantEntry.student, smartId: occupantEntry.smartId, studentGender: occupantEntry.studentGender, expiry: occupantEntry.expiry, shift: branchShift.name }
                                : { ...seat, shift: branchShift.name };
                              onSelectSeat(focused);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                e.stopPropagation();
                                onSelectSeat(occupantEntry ? { ...seat, student: occupantEntry.student, smartId: occupantEntry.smartId, shift: branchShift.name } : { ...seat, shift: branchShift.name });
                              }
                            }}
                            title={chipTitle}
                            className={`text-xs font-mono font-bold min-w-4 h-4 px-0.5 rounded flex items-center justify-center motion-safe:transition-all ${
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
