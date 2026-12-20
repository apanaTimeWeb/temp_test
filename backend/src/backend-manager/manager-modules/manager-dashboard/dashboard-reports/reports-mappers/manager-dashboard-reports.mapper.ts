// RESPONSIBILITY: Pure BigInt minor-unit conversion, calendar-date validation, and UTC-safe range helpers for dashboard reports (Rule 89).
// FLOW: repositories | services -> manager-dashboard-reports.mapper.ts -> domain values

import { ManagerDashboardReportsValidationException } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-exceptions/manager-dashboard-reports.exceptions.js';

import type { ManagerDashboardReportRange } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-domain/manager-dashboard-reports.domain.js';
import type {
  ManagerDashboardReportsDateWindow,
  ManagerDashboardReportsResolvedBounds,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-types/manager-dashboard-reports.types.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function assertValidReportDate(dateStr: string, field: string): string {
  const trimmed = dateStr.trim();
  if (!DATE_RE.test(trimmed)) {
    throw new ManagerDashboardReportsValidationException(`${field} must be YYYY-MM-DD`);
  }
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerDashboardReportsValidationException(`${field} is not a valid calendar date`);
  }
  return trimmed;
}

export function resolveReportDateBounds(
  businessDate: string,
  range: ManagerDashboardReportRange,
  customWindow?: ManagerDashboardReportsDateWindow,
): ManagerDashboardReportsResolvedBounds {
  const today = assertValidReportDate(businessDate, 'businessDate');
  if (customWindow?.startDate && customWindow?.endDate) {
    const startDate = assertValidReportDate(customWindow.startDate, 'startDate');
    const endDate = assertValidReportDate(customWindow.endDate, 'endDate');
    if (startDate > endDate) {
      throw new ManagerDashboardReportsValidationException('startDate must not be after endDate');
    }
    return { startDate, endDate, businessDate: today };
  }
  const [y, m, d] = today.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (range === 'This Week') {
    dt.setUTCDate(dt.getUTCDate() - 6);
    return { startDate: dt.toISOString().slice(0, 10), endDate: today, businessDate: today };
  }
  if (range === 'Last 30 Days') {
    dt.setUTCDate(dt.getUTCDate() - 29);
    return { startDate: dt.toISOString().slice(0, 10), endDate: today, businessDate: today };
  }
  return { startDate: `${today.slice(0, 7)}-01`, endDate: today, businessDate: today };
}

/**
 * Converts integer minor units (paise) to rounded major units using BigInt arithmetic (no floats).
 */
export function minorToMajorRounded(raw: string | number | null | undefined): number {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerDashboardReportsValidationException('Invalid minor-unit monetary value');
  }
  const big = BigInt(str);
  if (big <= 0n) return 0;
  const rounded = (big + 50n) / 100n;
  if (rounded > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerDashboardReportsValidationException('Monetary value exceeds safe integer precision');
  }
  return Number(rounded);
}

export class ManagerDashboardReportsMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
