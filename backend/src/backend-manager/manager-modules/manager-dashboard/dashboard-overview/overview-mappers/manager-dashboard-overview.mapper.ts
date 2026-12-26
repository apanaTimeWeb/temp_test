// RESPONSIBILITY: Pure date-range, BigInt minor-unit, and domain status mapping helpers for dashboard overview (Rule 89).
// FLOW: repositories | services -> manager-dashboard-overview.mapper.ts -> domain values

import { ManagerDashboardOverviewValidationException } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-exceptions/manager-dashboard-overview.exceptions.js';

import type {
  ManagerDashboardOverviewEnquiryStatus,
  ManagerDashboardOverviewSeatStatus,
  ManagerDashboardOverviewShiftLabel,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain.js';
import type {
  ManagerDashboardOverviewFilters,
  OverviewDateRange,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseSafeMinorInt(raw: string | number | null | undefined, field: string): number {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerDashboardOverviewValidationException(`Invalid minor-unit integer for ${field}`);
  }
  const big = BigInt(str);
  if (big < BigInt(Number.MIN_SAFE_INTEGER) || big > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerDashboardOverviewValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(big);
}

export function assertValidCalendarDate(dateStr: string, field: string): string {
  const trimmed = dateStr.trim();
  if (!DATE_RE.test(trimmed)) {
    throw new ManagerDashboardOverviewValidationException(`${field} must be YYYY-MM-DD`);
  }
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerDashboardOverviewValidationException(`${field} is not a valid calendar date`);
  }
  return trimmed;
}

export function resolveOverviewDateRange(
  businessDate: string,
  filters?: ManagerDashboardOverviewFilters,
  clock?: { readonly timezone?: string; readonly timeHHMM?: string },
): OverviewDateRange {
  const today = assertValidCalendarDate(businessDate, 'businessDate');
  const range = filters?.timeRange?.trim().toLowerCase() ?? 'today';
  const extra = {
    ...(clock?.timezone ? { timezone: clock.timezone } : {}),
    ...(clock?.timeHHMM ? { currentTimeHHMM: clock.timeHHMM } : {}),
  };

  if (range === 'custom') {
    if (!filters?.startDate?.trim() || !filters?.endDate?.trim()) {
      throw new ManagerDashboardOverviewValidationException(
        'Both startDate and endDate are required when timeRange is custom',
      );
    }
    const startDate = assertValidCalendarDate(filters.startDate, 'startDate');
    const endDate = assertValidCalendarDate(filters.endDate, 'endDate');
    if (startDate > endDate) {
      throw new ManagerDashboardOverviewValidationException('startDate cannot be after endDate');
    }
    if (endDate > today) {
      throw new ManagerDashboardOverviewValidationException('endDate cannot be in the future');
    }
    return { startDate, endDate, businessDate: today, ...extra };
  }
  if (range === 'this_week' || range === 'week') {
    const [y, m, d] = today.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const day = dt.getUTCDay();
    dt.setUTCDate(dt.getUTCDate() - (day === 0 ? 6 : day - 1));
    return { startDate: dt.toISOString().slice(0, 10), endDate: today, businessDate: today, ...extra };
  }
  if (range === 'this_month' || range === 'month') {
    return { startDate: `${today.slice(0, 7)}-01`, endDate: today, businessDate: today, ...extra };
  }
  return { startDate: today, endDate: today, businessDate: today, ...extra };
}

export function mapOverviewSeatStatus(rawStatus: string, isExpiring: boolean): ManagerDashboardOverviewSeatStatus {
  const norm = rawStatus.toUpperCase();
  if (norm === 'MAINTENANCE') return 'maintenance';
  if (norm === 'BROKEN') return 'broken';
  if (norm === 'EXPIRING') return 'expiring';
  if (isExpiring && norm === 'OCCUPIED') return 'expiring';
  if (norm === 'OCCUPIED') return 'occupied';
  return 'available';
}

export function mapOverviewShiftLabel(rawShift: string | null): ManagerDashboardOverviewShiftLabel {
  const norm = (rawShift ?? '').toLowerCase();
  if (norm.includes('morning')) return 'Morning';
  if (norm.includes('afternoon')) return 'Afternoon';
  if (norm.includes('evening')) return 'Evening';
  if (norm.includes('night')) return 'Night';
  return 'Full Day';
}

export function mapOverviewEnquiryStatus(rawStatus: string): ManagerDashboardOverviewEnquiryStatus {
  switch (rawStatus.toUpperCase()) {
    case 'VISITED':
      return 'Visited';
    case 'FOLLOW_UP':
    case 'INTERESTED':
      return 'Interested';
    case 'CONVERTED':
      return 'Converted';
    case 'LOST':
      return 'Lost';
    default:
      return 'New';
  }
}
