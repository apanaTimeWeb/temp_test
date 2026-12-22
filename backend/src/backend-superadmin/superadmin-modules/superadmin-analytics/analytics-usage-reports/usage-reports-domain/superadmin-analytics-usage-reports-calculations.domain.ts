// RESPONSIBILITY: Pure domain helpers for usage reports: date bounds, pagination, LIKE escape, IP/UUID validation, storage conversion, status normalization, and export summary (Rule 7, Rule 10, Rule 92).
// FLOW: analytics-usage-reports service/mappers/repositories -> superadmin-analytics-usage-reports-calculations.domain.ts

import { isIP } from 'node:net';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS,
  UUID_V4_REGEX,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { SuperadminAnalyticsUsageReportsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';

import type {
  UsageAnalyticsExportFormat,
  UsageAnalyticsExportInput,
  UsageTablePaymentStatus,
  UsageTableStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

const MS_PER_DAY = 86_400_000;
const BYTES_PER_GIB = 1024 * 1024 * 1024;
const DAY_PRESETS: Readonly<Record<string, number>> = {
  THIS_WEEK: 7, last_7_days: 7, THIS_MONTH: 30, LAST_30_DAYS: 30, last_30_days: 30, LAST_90_DAYS: 90, last_90_days: 90,
};

export function normalizeFilterSentinel(value?: string): string | undefined {
  const trimmed = value?.trim();
  return !trimmed || trimmed.toUpperCase() === 'ALL' ? undefined : trimmed;
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function isUuidV4(value?: string | null): value is string {
  return typeof value === 'string' && UUID_V4_REGEX.test(value);
}

export function normalizeAuditIpAddress(value?: string | null): string | null {
  const candidate = value?.split(',')[0]?.trim() ?? '';
  return !candidate || candidate.length > 45 || isIP(candidate) === 0 ? null : candidate;
}

export function bytesToGigabytes(bytes: number, decimals = 3): number {
  return !Number.isFinite(bytes) || bytes <= 0 ? 0 : Number((bytes / BYTES_PER_GIB).toFixed(decimals));
}

export function normalizeUsageStatus(raw?: string | null): UsageTableStatus {
  const upper = String(raw ?? 'ACTIVE').toUpperCase();
  if (upper === 'ACTIVE' || upper === 'TRIAL') return 'ACTIVE';
  if (upper === 'SUSPENDED') return 'SUSPENDED';
  return upper === 'DRAFT' || upper === 'PROVISIONING' ? 'PROVISIONING' : 'DORMANT';
}

export function normalizeUsagePaymentStatus(raw?: string | null): UsageTablePaymentStatus {
  const upper = String(raw ?? 'PENDING').toUpperCase();
  return upper === 'PAID' || upper === 'OVERDUE' ? upper : 'PENDING';
}

export function resolvePaginationBounds(pageInput?: number, limitInput?: number): { page: number; limit: number; offset: number } {
  const rawPage = Number(pageInput ?? SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_PAGE);
  const rawLimit = Number(limitInput ?? SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_LIMIT);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.MAX_LIMIT, Math.max(1, Math.floor(rawLimit)))
    : SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_LIMIT;
  return { page, limit, offset: (page - 1) * limit };
}

export function resolveDateBounds(
  filter: { readonly startDate?: string; readonly endDate?: string; readonly dateRange?: string } = {},
  now: Date = new Date(),
): { startDate?: string; endDate?: string } {
  const startMs = filter.startDate ? Date.parse(filter.startDate) : undefined;
  const endMs = filter.endDate ? Date.parse(filter.endDate) : undefined;
  if (filter.startDate && Number.isNaN(startMs)) throw new SuperadminAnalyticsUsageReportsValidationException('startDate must be a valid ISO-8601 timestamp');
  if (filter.endDate && Number.isNaN(endMs)) throw new SuperadminAnalyticsUsageReportsValidationException('endDate must be a valid ISO-8601 timestamp');
  if (startMs !== undefined && endMs !== undefined && startMs > endMs) {
    throw new SuperadminAnalyticsUsageReportsValidationException('startDate must be earlier than or equal to endDate');
  }
  if (filter.startDate || filter.endDate) {
    return {
      startDate: startMs !== undefined ? new Date(startMs).toISOString() : undefined,
      endDate: endMs !== undefined ? new Date(endMs).toISOString() : undefined,
    };
  }
  const range = filter.dateRange;
  if (!range || range === 'ALL_TIME' || range === 'all_time') return {};
  if (range === 'TODAY' || range === 'today') {
    const start = new Date(now);
    start.setUTCHours(0, 0, 0, 0);
    return { startDate: start.toISOString(), endDate: now.toISOString() };
  }
  if (range === 'LAST_MONTH') {
    return {
      startDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0)).toISOString(),
      endDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999)).toISOString(),
    };
  }
  if (range === 'THIS_YEAR' || range === 'this_year') {
    return { startDate: new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0)).toISOString(), endDate: now.toISOString() };
  }
  const days = Object.hasOwn(DAY_PRESETS, range) ? DAY_PRESETS[range] : undefined;
  return days ? { startDate: new Date(now.getTime() - days * MS_PER_DAY).toISOString(), endDate: now.toISOString() } : {};
}

export function resolveExportFormat(input: Pick<UsageAnalyticsExportInput, 'exportFormat' | 'format'>): UsageAnalyticsExportFormat {
  if (input.exportFormat === 'CSV' || input.exportFormat === 'JSON') return input.exportFormat;
  return input.format === 'json' || input.format === 'download' ? 'JSON' : 'CSV';
}

export function buildExportSummaryMessage(exportedCount: number, totalMatchedCount: number, format: UsageAnalyticsExportFormat): string {
  return totalMatchedCount > exportedCount
    ? `Exported ${exportedCount} usage records as ${format} (truncated from ${totalMatchedCount} matching records; limit ${SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.EXPORT_MAX_ROWS})`
    : `Exported ${exportedCount} usage records as ${format}`;
}
