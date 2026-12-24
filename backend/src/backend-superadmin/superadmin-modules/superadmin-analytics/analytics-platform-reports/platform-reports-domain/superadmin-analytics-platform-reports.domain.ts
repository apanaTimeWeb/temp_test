// RESPONSIBILITY: Pure framework-free domain calculations and normalizers for analytics-platform-reports (Rule 89).
// FLOW: SuperadminAnalyticsPlatformReportsService | Repositories -> superadmin-analytics-platform-reports.domain.ts

import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';

import type {
  PlatformAnalyticsExportInput,
  PlatformAnalyticsFilterInput,
  PlatformExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IPV4_REGEX = /^(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)$/;
const IPV6_REGEX = /^[0-9a-f:]{2,45}$/i;

/**
 * Normalizes optional dropdown sentinel values ('ALL' or blank) to undefined.
 */
export function normalizeFilterSentinel(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (trimmed === '' || trimmed.toUpperCase() === 'ALL') return undefined;
  return trimmed;
}

/**
 * Validates whether a candidate string is a RFC 4122 UUIDv4.
 */
export function isUuidV4(value?: string | null): value is string {
  return typeof value === 'string' && UUID_V4_REGEX.test(value.trim());
}

/**
 * Sanitizes an IP address before persisting to PostgreSQL inet column.
 */
export function normalizeAuditIpAddress(ip?: string): string | null {
  if (!ip) return null;
  const trimmed = ip.trim();
  if (IPV4_REGEX.test(trimmed)) return trimmed;
  if (trimmed.includes(':') && IPV6_REGEX.test(trimmed)) return trimmed;
  return null;
}

/**
 * Escapes SQL LIKE/ILIKE wildcard metacharacters (`\`, `%`, `_`).
 */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/**
 * Clamps pagination page and limit safely into integer bounds.
 */
export function resolvePaginationBounds(pageInput?: number, limitInput?: number): {
  readonly page: number;
  readonly limit: number;
  readonly offset: number;
} {
  const rawPage = Number(pageInput ?? SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_PAGE);
  const rawLimit = Number(limitInput ?? SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_LIMIT);
  const page = Number.isFinite(rawPage)
    ? Math.max(1, Math.floor(rawPage))
    : SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_PAGE;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_LIMIT, Math.max(1, Math.floor(rawLimit)))
    : SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_LIMIT;
  return { page, limit, offset: (page - 1) * limit };
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Resolves ISO-8601 date bounds from explicit startDate/endDate or dateRange preset in UTC (Rule 71).
 */
export function resolveDateBounds(
  filter: PlatformAnalyticsFilterInput,
  now: Date = new Date(),
): { readonly startDate?: string; readonly endDate?: string } {
  if (filter.startDate || filter.endDate) {
    const startRaw = filter.startDate?.trim();
    const endRaw = filter.endDate?.trim();
    return {
      startDate: startRaw && DATE_ONLY_REGEX.test(startRaw) ? `${startRaw}T00:00:00.000Z` : startRaw,
      endDate: endRaw && DATE_ONLY_REGEX.test(endRaw) ? `${endRaw}T23:59:59.999Z` : endRaw,
    };
  }
  switch (filter.dateRange) {
    case 'today': {
      const start = new Date(now);
      start.setUTCHours(0, 0, 0, 0);
      return { startDate: start.toISOString(), endDate: now.toISOString() };
    }
    case 'last_7_days':
      return { startDate: new Date(now.getTime() - 7 * 86_400_000).toISOString(), endDate: now.toISOString() };
    case 'last_30_days':
      return { startDate: new Date(now.getTime() - 30 * 86_400_000).toISOString(), endDate: now.toISOString() };
    case 'last_90_days':
      return { startDate: new Date(now.getTime() - 90 * 86_400_000).toISOString(), endDate: now.toISOString() };
    case 'this_year':
      return { startDate: new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0)).toISOString(), endDate: now.toISOString() };
    case 'all_time':
    default:
      return {};
  }
}

/**
 * Resolves canonical export format ('CSV' | 'JSON') honoring frontend `format` aliases accurately.
 */
export function resolveExportFormat(input: Pick<PlatformAnalyticsExportInput, 'exportFormat' | 'format'>): PlatformExportFormat {
  if (input.exportFormat === 'JSON' || input.exportFormat === 'CSV') return input.exportFormat;
  if (input.format === 'json' || input.format === 'download') return 'JSON';
  return 'CSV';
}

/**
 * Computes consistent churn, net retention, active rate, and REAL growth rate metrics.
 * Intent: Never equate netRetentionPercent (100 - churn) with platform growthRate; growth requires new additions vs prior baseline.
 * Edge Cases: When totalCount === 0: churnRate=0, activeAccountsRate=0, growthRate=0, netRetentionPercent=100. When priorBaselineCount <= 0: growthRate=0.
 */
export function computePlatformRetentionMetrics(
  activeCount: number,
  churnedCount: number,
  totalCount: number,
  newInPeriodCount = 0,
  priorBaselineCount = 0,
): {
  readonly churnRatePercent: number;
  readonly netRetentionPercent: number;
  readonly activeAccountsRate: number;
  readonly growthRate: number;
} {
  if (totalCount <= 0) {
    return { churnRatePercent: 0, netRetentionPercent: 100, activeAccountsRate: 0, growthRate: 0 };
  }
  const churnRatePercent = Number(((churnedCount / totalCount) * 100).toFixed(1));
  const netRetentionPercent = Number((100 - churnRatePercent).toFixed(1));
  const activeAccountsRate = Number(((activeCount / totalCount) * 100).toFixed(1));
  const growthRate = priorBaselineCount > 0 ? Number(((Math.max(0, newInPeriodCount) / priorBaselineCount) * 100).toFixed(1)) : 0;
  return {
    churnRatePercent,
    netRetentionPercent,
    activeAccountsRate,
    growthRate,
  };
}

/**
 * Formats an honest export summary message reflecting truncation when totalCount exceeds exported items.
 */
export function buildExportSummaryMessage(exportedCount: number, totalCount: number, format: PlatformExportFormat): string {
  if (totalCount > exportedCount) {
    return `Exported ${exportedCount} of ${totalCount} platform records as ${format} (capped at ${SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_LIMIT} per request)`;
  }
  return `Exported ${exportedCount} platform records as ${format}`;
}
