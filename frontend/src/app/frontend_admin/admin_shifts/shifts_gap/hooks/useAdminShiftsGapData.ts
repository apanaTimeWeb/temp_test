'use client';
// DATA FLOW: AdminShiftsShiftGapPage -> useAdminShiftsGapData -> admin_shifts_gap.api -> backend.

import { fetchAdminShiftsGap } from '@/app/frontend_admin/admin_shifts/shifts_gap/api/admin_shifts_gap.api';
import {
  ADMIN_SHIFTS_GAP_QUERY_KEYS,
  buildShiftsGapScopeKey,
  type AdminShiftsGapQueryScope,
} from '@/app/frontend_admin/admin_shifts/shifts_gap/api/admin_shifts_gap.query_keys';
import { ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY } from '@/app/frontend_admin/admin_shifts/shifts_gap/constants/admin_shifts_gap.constants';
import type {
  AdminShiftsShiftGapFixture,
  ShiftGapAuditRecord,
  ShiftGapRecommendationTier,
} from '@/app/frontend_admin/admin_shifts/shifts_gap/types/AdminShiftsGapTypes';
import { toShiftsGapApiError } from '@/app/frontend_admin/admin_shifts/shifts_gap/utils/resolveAdminShiftsGapErrorMessage';
import { getCurrentUser } from '@/lib/auth';
import { displayValue } from '@/lib/display_value';
import { useQuery } from '@tanstack/react-query';
import { useRef } from 'react';

function parseHour(timeStr: string, fallback: number): number {
  const m = /^(\d{1,2})/.exec(String(timeStr ?? '').trim());
  const h = m ? Number(m[1]) : fallback;
  return Number.isFinite(h) ? h : fallback;
}

function getRecommendationTier(gapPercent: number): ShiftGapRecommendationTier {
  if (gapPercent > 40) return 'HIGH_IDLE';
  if (gapPercent > 20) return 'MODERATE_IDLE';
  return 'HEALTHY';
}

function buildGapRecommendation(gapPercent: number): string {
  if (gapPercent > 40) return 'Consider bundled off-peak passes or flexible hourly packs to fill high idle capacity.';
  if (gapPercent > 20) return 'Run targeted renewal or referral discounts for this shift window.';
  return 'Utilization is healthy; monitor waitlist before adjusting pricing.';
}

function mapShiftGapRow(raw: unknown): AdminShiftsShiftGapFixture {
  const r = raw as Record<string, unknown>;
  const startTime = typeof r.startTime === 'string' && r.startTime.trim() ? r.startTime.trim() : '';
  const endTime = typeof r.endTime === 'string' && r.endTime.trim() ? r.endTime.trim() : '';
  const startH = parseHour(startTime || '6', 6);
  const endH = parseHour(endTime || '12', 12);
  const capacity = Math.max(0, Number(r.capacity ?? 0));
  const occupied = Math.max(0, Number(r.occupiedSeats ?? 0));
  const vacant = Math.max(0, Number(r.vacantSeats ?? capacity - occupied));
  const monthlyMajorPerSeat = Math.round(Number(r.monthlyPriceMinor ?? 0) / 100);
  const dailyLoss = Math.round((vacant * monthlyMajorPerSeat) / 30);
  return {
    id: String(r.shiftId ?? ''),
    branchId: typeof r.branchId === 'string' ? r.branchId : undefined,
    branchName: r.branchName ? displayValue(r.branchName) : undefined,
    name: displayValue(r.shiftName),
    startTime: startTime || undefined,
    endTime: endTime || undefined,
    currency: typeof r.currency === 'string' && r.currency.trim() ? r.currency.trim() : ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY,
    occupied,
    capacity,
    booked: occupied > 0 ? [{ startH, endH, label: String(occupied) }] : [],
    gaps: vacant > 0 ? [{ startH, endH, seats: vacant, revLoss: dailyLoss }] : [],
  };
}

function mapShiftGapAuditRow(raw: unknown): ShiftGapAuditRecord {
  const r = raw as Record<string, unknown>;
  const capacity = Math.max(0, Number(r.capacity ?? 0));
  const occupied = Math.max(0, Number(r.occupiedSeats ?? 0));
  const vacant = Math.max(0, Number(r.vacantSeats ?? capacity - occupied));
  const gapPercent = capacity > 0 ? Math.min(100, Math.round((vacant / capacity) * 100)) : 0;
  const monthlyMajorPerSeat = Math.round(Number(r.monthlyPriceMinor ?? 0) / 100);
  const monthlyLeakage = vacant * monthlyMajorPerSeat;
  const dailyGapLoss = Math.round(monthlyLeakage / 30);
  const startTime = displayValue(r.startTime);
  const endTime = displayValue(r.endTime);

  return {
    id: String(r.shiftId ?? ''),
    branchId: typeof r.branchId === 'string' ? r.branchId : undefined,
    branchName: displayValue(r.branchName),
    shiftName: displayValue(r.shiftName),
    timings: `${startTime} – ${endTime}`,
    totalSeats: capacity,
    assignedSeats: occupied,
    gapSeats: vacant,
    gapPercent,
    dailyGapLoss,
    monthlyLeakage,
    currency: typeof r.currency === 'string' && r.currency.trim() ? r.currency.trim() : ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY,
    recommendationTier: getRecommendationTier(gapPercent),
    recommendation: buildGapRecommendation(gapPercent),
  };
}

function buildSessionScope(branchId?: string): AdminShiftsGapQueryScope {
  const user = getCurrentUser('admin');
  const scope: AdminShiftsGapQueryScope = { branchId };
  if (user?.libraryId) scope.libraryId = user.libraryId;
  if (user?.userId) scope.userId = user.userId;
  if (user?.role) scope.role = user.role;
  return scope;
}

export function useAdminShiftsGapData(selectedBranchId: string | undefined) {
  const scope = buildSessionScope(selectedBranchId);
  const scopeKey = buildShiftsGapScopeKey(scope);
  const prevScopeKeyRef = useRef(scopeKey);

  const gapsQuery = useQuery({
    queryKey: ADMIN_SHIFTS_GAP_QUERY_KEYS.list(scope),
    placeholderData: (previousData) => {
      if (prevScopeKeyRef.current !== scopeKey) {
        prevScopeKeyRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
    queryFn: async () => {
      const res = await fetchAdminShiftsGap(selectedBranchId, 1, 100);
      if (!res.success) {
        throw toShiftsGapApiError(res, 'Failed to load shift gap analytics');
      }
      const rows = Array.isArray(res.data) ? res.data : [];
      return {
        gaps: rows.map(mapShiftGapRow),
        auditRecords: rows.map(mapShiftGapAuditRow),
      };
    },
  });

  return {
    gaps: gapsQuery.data?.gaps ?? [],
    auditRecords: gapsQuery.data?.auditRecords ?? [],
    isLoading: gapsQuery.isLoading,
    isError: gapsQuery.isError,
    error: gapsQuery.error,
    refetch: gapsQuery.refetch,
  };
}
