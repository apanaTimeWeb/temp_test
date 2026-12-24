// RESPONSIBILITY: Pure DB-row to domain mappers for analytics-platform-reports (Rule 89).
// FLOW: ReadRepository | AnalyticsRepository -> superadmin-analytics-platform-reports.mapper.ts -> domain items

import type {
  PlatformAccountStatus,
  PlatformGrowthSqlRow,
  PlatformGrowthTimelinePoint,
  PlatformLibraryItemSqlRow,
  PlatformLibraryReportItem,
  PlatformPaymentStatus,
  PlatformStatusDistributionItem,
  PlatformStatusSqlRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

/**
 * Maps raw database library status values into canonical 4-state UI status.
 */
export function normalizePlatformAccountStatus(raw?: string | null): PlatformAccountStatus {
  const upper = String(raw ?? 'INACTIVE').toUpperCase();
  if (upper === 'ACTIVE' || upper === 'TRIAL') return 'ACTIVE';
  if (upper === 'SUSPENDED') return 'SUSPENDED';
  if (upper === 'CHURNED' || upper === 'ARCHIVED') return 'CHURNED';
  return 'INACTIVE';
}

/**
 * Maps raw invoice payment status values into canonical platform report payment status.
 */
export function normalizePlatformPaymentStatus(raw?: string | null): PlatformPaymentStatus {
  const upper = String(raw ?? 'PENDING').toUpperCase();
  if (upper === 'PAID' || upper === 'FAILED' || upper === 'OVERDUE') return upper;
  return 'PENDING';
}

/**
 * Maps monthly growth SQL rows to typed domain timeline points.
 */
export function mapPlatformGrowthRows(rows: readonly PlatformGrowthSqlRow[]): PlatformGrowthTimelinePoint[] {
  return rows.map((row) => ({
    period: String(row.period ?? ''),
    newLibraries: Number(row.new_libraries ?? 0),
    newBranches: Number(row.new_branches ?? 0),
    activeTotal: Number(row.active_total ?? 0),
  }));
}

/**
 * Maps status distribution SQL rows to percentage breakdown items.
 */
export function mapPlatformStatusRows(
  rows: readonly PlatformStatusSqlRow[],
  totalLibraries: number,
): PlatformStatusDistributionItem[] {
  return rows.map((row) => {
    const count = Number(row.cnt ?? 0);
    return {
      status: normalizePlatformAccountStatus(row.status_group),
      count,
      percentage: totalLibraries > 0 ? Math.round((count / totalLibraries) * 1000) / 10 : 0,
    };
  });
}

/**
 * Maps library directory SQL rows to pure domain records without fabricating timestamps.
 */
export function mapPlatformLibraryItemRows(rows: readonly PlatformLibraryItemSqlRow[]): PlatformLibraryReportItem[] {
  return rows.map((row) => ({
    id: row.id,
    libraryName: row.name ?? 'Unnamed Library',
    libraryCode: row.code ?? '',
    branchCount: Number(row.branch_count ?? 0),
    city: row.city ?? '',
    state: row.state ?? '',
    adminName: row.owner_name?.trim() || '',
    adminEmail: row.contact_email ?? '',
    plan: row.plan_name?.trim() || 'Unassigned',
    status: normalizePlatformAccountStatus(row.status),
    paymentStatus: normalizePlatformPaymentStatus(row.payment_status),
    createdDate: row.created_at ? new Date(row.created_at).toISOString() : '',
    lastActiveDate: row.updated_at ? new Date(row.updated_at).toISOString() : '',
  }));
}
