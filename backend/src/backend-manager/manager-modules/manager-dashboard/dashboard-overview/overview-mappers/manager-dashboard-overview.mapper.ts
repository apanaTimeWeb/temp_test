// RESPONSIBILITY: Pure domain-persistence mapper for manager-dashboard-overview (Rule 89).
// FLOW: services -> ManagerDashboardOverviewMapper -> mapped output

import type {
  ManagerDashboardOverviewEnquiryStatus,
  ManagerDashboardOverviewSeatStatus,
  ManagerDashboardOverviewShiftLabel,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain.js';

export interface ManagerDashboardOverviewRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerDashboardOverviewMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}

export function resolveOverviewDateRange(filters?: { timeRange?: string; startDate?: string; endDate?: string }): {
  startDate: string;
  endDate: string;
} {
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  if (filters?.timeRange === 'custom' && filters.startDate && filters.endDate) {
    return { startDate: filters.startDate, endDate: filters.endDate };
  }
  if (filters?.timeRange === 'this_week' || filters?.timeRange === 'week') {
    const d = new Date(now);
    const day = d.getDay();
    d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
    return { startDate: d.toISOString().slice(0, 10), endDate: todayIso };
  }
  if (filters?.timeRange === 'this_month' || filters?.timeRange === 'month') {
    return { startDate: `${todayIso.slice(0, 7)}-01`, endDate: todayIso };
  }
  return { startDate: todayIso, endDate: todayIso };
}

export function mapOverviewSeatStatus(rawStatus: string, isExpiring: boolean): ManagerDashboardOverviewSeatStatus {
  if (isExpiring) return 'expiring';
  const norm = rawStatus.toUpperCase();
  if (norm === 'OCCUPIED' || norm === 'ALLOCATED' || norm === 'RESERVED') return 'occupied';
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
