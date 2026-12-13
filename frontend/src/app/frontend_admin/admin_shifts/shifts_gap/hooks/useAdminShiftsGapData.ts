'use client';

import { ADMIN_SHIFTS_GAP_QUERY_KEYS } from '@/app/frontend_admin/admin_shifts/shifts_gap/api/admin_shifts_gap.query_keys';
import { fetchAdminShiftsGap } from '@/app/frontend_admin/admin_shifts/shifts_gap/api/admin_shifts_gap.api';
import type { AdminShiftsShiftGapFixture } from '@/app/frontend_admin/admin_shifts/shifts_gap/types/AdminShiftsGapTypes';
import { displayValue } from '@/lib/display_value';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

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
    name: displayValue(r.shiftName),
    occupied,
    capacity,
    booked: occupied > 0 ? [{ startH, endH, label: `${occupied} occupied` }] : [],
    gaps: vacant > 0 ? [{ startH, endH, seats: vacant, revLoss: vacant * 600 }] : [],
  };
}

export function useAdminShiftsGapData(selectedBranchId: string | undefined) {
  const gapsQuery = useQuery({
    queryKey: ADMIN_SHIFTS_GAP_QUERY_KEYS.list({ branchId: selectedBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<AdminShiftsShiftGapFixture[]> => {
      const res = await fetchAdminShiftsGap(selectedBranchId);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load shift gap analytics');
      }
      const rows = Array.isArray(res.data) ? res.data : [];
      return rows.map(mapShiftGapRow);
    },
  });

  return {
    gaps: gapsQuery.data ?? [],
    isLoading: gapsQuery.isLoading,
    isError: gapsQuery.isError,
    error: gapsQuery.error,
    refetch: gapsQuery.refetch,
  };
}
