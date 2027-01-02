'use client';

import { LEGEND_ITEMS } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/constants/ManagerSeatsMatrixConstants';
import type { SeatMatrixBranchShift } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { buildShiftLedCodeMap } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixShiftCodes';
import { formatTime12h } from '@/lib/format_time_12h';
import { Armchair, Clock, Info } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerSeatsMatrixGridLegendProps {
  shifts?: SeatMatrixBranchShift[];
}

/** Desk status and dynamic branch shift LED indicator legend for the interactive Seat Matrix grid. */
export function ManagerSeatsMatrixGridLegend({ shifts = [] }: ManagerSeatsMatrixGridLegendProps) {
  const tManagerUi = useTranslations('manager.manager_seat_matrix.ui');
  const shiftLedCodes = buildShiftLedCodeMap(shifts);
  const shiftBadges = shifts.map((shift, idx) => ({
    key: shift.id || `${shift.name}-${idx}`,
    code: shiftLedCodes.get(shift.id || shift.name) ?? (shift.name.trim()[0] || '?').toUpperCase(),
    name: shift.name,
    hours: shift.startTime && shift.endTime
      ? `${formatTime12h(shift.startTime)}–${formatTime12h(shift.endTime)}`
      : `Branch Shift ${idx + 1}`,
  }));

  return (
    <div className="p-3.5 sm:p-4 bg-card border border-border rounded-2xl shadow-sm space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3.5 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 shrink-0">
            <Armchair size={14} className="text-text-primary" /> Desk Status:
          </span>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            {LEGEND_ITEMS.map(({ cls, labelKey }) => (
              <div key={labelKey} className="flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-full shrink-0 ${
                    cls === 'ss-legend-dot--success'
                      ? 'bg-success'
                      : cls === 'ss-legend-dot--danger'
                        ? 'bg-danger'
                        : cls === 'ss-legend-dot--info'
                          ? 'bg-info'
                          : cls === 'ss-legend-dot--warning'
                            ? 'bg-warning'
                            : 'bg-text-disabled border border-border'
                  }`}
                />
                <span className="text-text-primary font-semibold">{tManagerUi(labelKey)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 shrink-0">
            <Clock size={13} className="text-text-primary" /> Shift LED Colors:
          </span>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-success-bg border border-success text-success-text">
              <span className="w-2 h-2 rounded-full bg-success" />
              Green = Vacant (Available)
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-danger-bg border border-danger text-danger-text">
              <span className="w-2 h-2 rounded-full bg-danger" />
              Red = Booked (Occupied)
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 shrink-0">
            <Clock size={13} className="text-text-primary" /> Daily Shift LEDs:
          </span>
          <div className="flex flex-wrap items-center gap-2 font-medium">
            {shiftBadges.length > 0 ? (
              shiftBadges.map((badge) => (
                <div key={badge.key} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface border border-border">
                  <span className="min-w-5 h-5 px-1 rounded font-mono font-bold text-xs flex items-center justify-center bg-primary-subtle text-text-primary border border-border">
                    {badge.code}
                  </span>
                  <span className="text-text-primary font-semibold">{badge.name}</span>
                  <span className="text-xs text-text-secondary font-mono">{badge.hours}</span>
                </div>
              ))
            ) : (
              <span className="text-xs text-text-secondary">No active branch shifts configured.</span>
            )}
          </div>
        </div>

        <div className="text-xs text-text-secondary flex items-center gap-1.5 shrink-0 bg-surface px-3 py-1 rounded-lg border border-border">
          <Info size={13} className="text-text-primary shrink-0" />
          <span>LED badges match this branch&apos;s active shifts. Green = shift vacant; Red = shift booked.</span>
        </div>
      </div>
    </div>
  );
}
