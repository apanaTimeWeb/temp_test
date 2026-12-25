'use client';
// DATA FLOW: AdminShiftsShiftGapPage -> useAdminShiftsGapData -> admin_shifts_gap.api -> backend.

import { fetchAdminShiftsGap, type AdminShiftsGapDto } from '@/app/frontend_admin/admin_shifts/shifts_gap/api/admin_shifts_gap.api';
import { ADMIN_SHIFTS_GAP_QUERY_KEYS, buildShiftsGapScopeKey, type AdminShiftsGapQueryScope } from '@/app/frontend_admin/admin_shifts/shifts_gap/api/admin_shifts_gap.query_keys';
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
  const m = /^(\d{1,2})(?::(\d{1,2}))?/.exec(String(timeStr ?? '').trim());
  if (!m) return fallback;
  const h = Number(m[1]);
  const mins = m[2] ? Number(m[2]) : 0;
  return Number.isFinite(h) && Number.isFinite(mins) ? h + mins / 60 : fallback;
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

function getSubunitDivisor(currency: string): number {
  const code = /^[A-Z]{3}$/.test(currency.trim().toUpperCase()) ? currency.trim().toUpperCase() : ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY;
  return 10 ** (new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2);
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
  const currency = typeof r.currency === 'string' && r.currency.trim() ? r.currency.trim().toUpperCase() : ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY;
  const dailyLoss = Math.round(((vacant * Number(r.monthlyPriceMinor ?? 0)) / 30 / getSubunitDivisor(currency)) * 100) / 100;
  return {
    id: String(r.shiftId ?? ''),
    branchId: typeof r.branchId === 'string' ? r.branchId : undefined,
    branchName: r.branchName ? displayValue(r.branchName) : undefined,
    name: displayValue(r.shiftName),
    startTime: startTime || undefined,
    endTime: endTime || undefined,
    currency,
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
  const currency = typeof r.currency === 'string' && r.currency.trim() ? r.currency.trim().toUpperCase() : ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY;
  const divisor = getSubunitDivisor(currency);
  const monthlyPriceMinor = Number(r.monthlyPriceMinor ?? 0);
  const monthlyLeakage = Math.round(((vacant * monthlyPriceMinor) / divisor) * 100) / 100;
  const dailyGapLoss = Math.round(((vacant * monthlyPriceMinor) / 30 / divisor) * 100) / 100;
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

  const gapsQuery = useQuery<{ gaps: AdminShiftsShiftGapFixture[]; auditRecords: ShiftGapAuditRecord[] }>({
    queryKey: [...ADMIN_SHIFTS_GAP_QUERY_KEYS.list(scope), { page: 1, limit: 100 }],
    placeholderData: (previousData) => {
      if (prevScopeKeyRef.current !== scopeKey) {
        prevScopeKeyRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
    queryFn: async ({ signal }): Promise<{ gaps: AdminShiftsShiftGapFixture[]; auditRecords: ShiftGapAuditRecord[] }> => {
      const first = await fetchAdminShiftsGap(selectedBranchId, 1, 100, signal);
      if (!first.success) throw toShiftsGapApiError(first, 'Failed to load shift gap analytics');
      const byId = new Map<string, AdminShiftsGapDto>();
      for (const row of Array.isArray(first.data) ? first.data : []) byId.set(`${row.branchId}:${row.shiftId}`, row);
      const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / 100)) || 1));
      for (let p = 2; p <= totalPages; p++) {
        const next = await fetchAdminShiftsGap(selectedBranchId, p, 100, signal);
        if (!next.success) throw toShiftsGapApiError(next, 'Failed to load shift gap analytics');
        for (const row of Array.isArray(next.data) ? next.data : []) byId.set(`${row.branchId}:${row.shiftId}`, row);
      }
      const rows = Array.from(byId.values());
      return { gaps: rows.map(mapShiftGapRow), auditRecords: rows.map(mapShiftGapAuditRow) };
    },
  });

  return {
    gaps: gapsQuery.data?.gaps ?? [],
    auditRecords: gapsQuery.data?.auditRecords ?? [],
    isLoading: gapsQuery.isPending,
    isError: gapsQuery.isError,
    error: gapsQuery.error,
    refetch: gapsQuery.refetch,
  };
}
