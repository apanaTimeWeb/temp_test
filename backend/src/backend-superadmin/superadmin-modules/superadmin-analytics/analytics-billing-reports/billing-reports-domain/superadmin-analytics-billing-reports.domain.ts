// RESPONSIBILITY: Pure framework-free domain calculations and input normalizers for analytics-billing-reports (Rule 89).
// FLOW: SuperadminAnalyticsBillingReportsService | Repositories -> superadmin-analytics-billing-reports.domain.ts

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';

import type {
  BillingAnalyticsExportInput,
  BillingAnalyticsFilterInput,
  BillingExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IPV4_REGEX = /^(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)$/;
const IPV6_REGEX = /^[0-9a-f:]{2,45}$/i;

/**
 * Normalizes optional UI dropdown sentinel values ('ALL' or blank) to undefined.
 * Intent: Keep SQL filter predicates clean and consistent.
 * Edge Cases: Trims surrounding whitespace; treats empty strings and 'ALL' identically as unfiltered.
 * Side Effects: None.
 * AI Notes: Pure domain helper — zero ORM/Nest imports.
 */
export function normalizeFilterSentinel(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (trimmed === '' || trimmed.toUpperCase() === 'ALL') return undefined;
  return trimmed;
}

/**
 * Validates whether a candidate string is a RFC 4122 UUIDv4.
 * Intent: Prevent invalid UUID casts inside PostgreSQL queries and audit logs.
 * Edge Cases: Returns false for null, undefined, empty string, or non-v4 UUIDs.
 * Side Effects: None.
 * AI Notes: Case-insensitive matching.
 */
export function isUuidV4(value?: string | null): value is string {
  return typeof value === 'string' && UUID_V4_REGEX.test(value.trim());
}

/**
 * Sanitizes an IP address before persisting to PostgreSQL inet column.
 * Intent: Avoid inet cast failures from malformed client or proxy headers.
 * Edge Cases: Handles IPv4-mapped IPv6 and rejects arbitrary strings.
 * Side Effects: None.
 * AI Notes: Returns null when missing or invalid.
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
 * Intent: Ensure user search strings match literally rather than expanding wildcards.
 * Edge Cases: Must always pair with `ESCAPE '\'` in SQL.
 * Side Effects: None.
 * AI Notes: Prevents accidental full-table wildcard scans.
 */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/**
 * Clamps pagination page and limit safely into integer bounds.
 * Intent: Prevent NaN, negative offsets, or excessive page sizes reaching SQL.
 * Edge Cases: Non-finite values revert to canonical defaults.
 * Side Effects: None.
 * AI Notes: Enforces MAX_LIMIT ceiling (100).
 */
export function resolvePaginationBounds(pageInput?: number, limitInput?: number): {
  readonly page: number;
  readonly limit: number;
  readonly offset: number;
} {
  const rawPage = Number(pageInput ?? SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_PAGE);
  const rawLimit = Number(limitInput ?? SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_LIMIT);
  const page = Number.isFinite(rawPage) ? Math.max(1, Math.floor(rawPage)) : SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_PAGE;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_LIMIT, Math.max(1, Math.floor(rawLimit)))
    : SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_LIMIT;
  return { page, limit, offset: (page - 1) * limit };
}

/**
 * Resolves ISO-8601 date bounds from explicit startDate/endDate or dateRange preset.
 * Intent: Keep preset date calculations deterministic in UTC (Rule 71).
 * Edge Cases: Explicit startDate/endDate override dateRange; 'all_time' yields empty bounds.
 * Side Effects: Reads current UTC wall clock when preset is active.
 * AI Notes: Caller validates ISO syntax and inverted bounds before invoking.
 */
export function resolveDateBounds(
  filter: BillingAnalyticsFilterInput,
  now: Date = new Date(),
): { readonly startDate?: string; readonly endDate?: string } {
  if (filter.startDate || filter.endDate) {
    return { startDate: filter.startDate, endDate: filter.endDate };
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
 * Resolves the canonical export format ('CSV' | 'JSON') from request DTO fields.
 * Intent: Honor explicit `exportFormat`, otherwise map frontend `format` aliases accurately.
 * Edge Cases: `format: 'download'` and `format: 'json'` resolve to 'JSON'.
 * Side Effects: None.
 * AI Notes: DTO must NOT default `exportFormat` prematurely or it masks `format`.
 */
export function resolveExportFormat(input: Pick<BillingAnalyticsExportInput, 'exportFormat' | 'format'>): BillingExportFormat {
  if (input.exportFormat === 'JSON' || input.exportFormat === 'CSV') {
    return input.exportFormat;
  }
  if (input.format === 'json' || input.format === 'download') {
    return 'JSON';
  }
  return 'CSV';
}

/**
 * Computes BIGINT-safe normalized MRR, ARR, and collection efficiency metrics.
 * Intent: Preserve integer precision for paise/minor-unit arithmetic; never treat raw period payments as MRR.
 * Edge Cases: Returns 0% efficiency when totalMinor is 0 to avoid divide-by-zero.
 * Side Effects: None.
 * AI Notes: Rule 73 / Rule 109 minor-unit compliance.
 */
export function computeBillingSummaryMetrics(
  paidMinor: string,
  totalMinor: string,
  normalizedMrrMinor = '0',
): {
  readonly paidMinorBig: bigint;
  readonly totalMinorBig: bigint;
  readonly mrrInr: number;
  readonly arrInr: number;
  readonly collectionEfficiencyPercent: number;
} {
  const paidMinorBig = BigInt(paidMinor);
  const totalMinorBig = BigInt(totalMinor);
  const mrrMinorBig = BigInt(normalizedMrrMinor);
  const mrrInr = Number((mrrMinorBig + 50n) / 100n);
  const collectionEfficiencyPercent =
    totalMinorBig > 0n ? Number((paidMinorBig * 1000n) / totalMinorBig) / 10 : 0;
  return {
    paidMinorBig,
    totalMinorBig,
    mrrInr,
    arrInr: mrrInr * 12,
    collectionEfficiencyPercent,
  };
}

/**
 * Formats an honest export summary message reflecting truncation when totalCount exceeds exported items.
 * Intent: Never conceal pagination caps during synchronous export responses.
 * Edge Cases: Displays exact exported vs total counts when capped.
 * Side Effects: None.
 * AI Notes: Consumed by exportReport response payload and audit reason.
 */
export function buildExportSummaryMessage(exportedCount: number, totalCount: number, format: BillingExportFormat): string {
  if (totalCount > exportedCount) {
    return `Exported ${exportedCount} of ${totalCount} billing records as ${format} (capped at ${SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_LIMIT} per request)`;
  }
  return `Exported ${exportedCount} billing records as ${format}`;
}
