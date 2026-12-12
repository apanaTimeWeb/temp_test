'use client';

import { fetchAdminShiftsGap } from '@/app/frontend_admin/admin_seats_shifts_lockers/shifts_gap/api/admin_shifts_gap.api';
import { ADMIN_SHIFTS_DEMO_SHIFT_GAPS } from '@/app/frontend_admin/admin_seats_shifts_lockers/shifts_gap/config/admin_shifts_gap.demo_data';
import type { AdminShiftsShiftGapFixture } from '@/app/frontend_admin/admin_seats_shifts_lockers/shifts_gap/types/AdminShiftsGapTypes';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

function parseHour(timeStr: string, fallback: number): number {
  const m = /^(\d{1,2})/.exec(String(timeStr ?? '').trim());
  const h = m ? Number(m[1]) : fallback;
  return Number.isFinite(h) ? h : fallback;
}

function mapShiftGapRow(raw: unknown): AdminShiftsShiftGapFixture {
  const r = raw as Record<string, unknown>;
  const startH = parseHour(String(r.startTime ?? '6'), 6);
  const endH = parseHour(String(r.endTime ?? '12'), 12);
  const capacity = Number(r.capacity ?? 0);
  const occupied = Number(r.occupiedSeats ?? 0);
  const vacant = Math.max(0, Number(r.vacantSeats ?? capacity - occupied));
  return {
    id: String(r.shiftId ?? ''),
    name: String(r.shiftName ?? 'Shift'),
    occupied,
    capacity,
    booked: occupied > 0 ? [{ startH, endH, label: `${occupied} occupied` }] : [],
    gaps: vacant > 0 ? [{ startH, endH, seats: vacant, revLoss: vacant * 600 }] : [],
  };
}

export function useAdminShiftsGapData(isDemoMode: boolean, selectedBranchId: string | undefined) {
  const [liveShiftGaps, setLiveShiftGaps] = useState<AdminShiftsShiftGapFixture[]>([]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminShiftsGap(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load shift gap analytics', { id: 'admin-shifts-gap-load-error' });
          setLiveShiftGaps([]);
          return;
        }
        const rows = Array.isArray(res.data) ? res.data : [];
        setLiveShiftGaps(rows.map(mapShiftGapRow));
      })
      .catch((err) => {
        if (active) {
          setLiveShiftGaps([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load shift gap analytics', { id: 'admin-shifts-gap-load-error' });
        }
      });
    return () => { active = false; };
  }, [isDemoMode, selectedBranchId]);

  return isDemoMode ? ADMIN_SHIFTS_DEMO_SHIFT_GAPS : liveShiftGaps;
}
