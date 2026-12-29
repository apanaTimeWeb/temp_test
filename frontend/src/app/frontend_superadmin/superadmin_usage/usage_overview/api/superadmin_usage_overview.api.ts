// RESPONSIBILITY: Typed API client for usage_overview with Zod validation and strict 1:1 backend routes.
// FLOW: Hooks -> superadmin_usage_overview.api.ts -> SUPERADMIN_USAGE_OVERVIEW_API

import { apiFetch } from '@/lib/api';
import { SUPERADMIN_USAGE_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/config/superadmin_usage_overview.url_config';
import {
  LibraryUsageRecordSchema,
  SystemUsageAggregatesSchema,
  UsageOverviewDetailEnvelopeSchema,
  UsageOverviewListEnvelopeSchema,
  UsageOverviewSummaryEnvelopeSchema,
} from '@/app/frontend_superadmin/superadmin_usage/usage_overview/schemas/SuperadminUsageOverviewSchema';
import type { LibraryUsageRecord, SystemUsageAggregates } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/types/SuperadminUsageOverviewTypes';

export interface UsageOverviewListQuery {
  search?: string;
  planTier?: string;
  severity?: string;
  page?: number;
  limit?: number;
}

export interface UsageOverviewListResult {
  items: LibraryUsageRecord[];
  total: number;
  page: number;
  limit: number;
  summary?: SystemUsageAggregates;
}

function unwrapEnvelope(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const obj = raw as Record<string, unknown>;
  if ('success' in obj && obj.success === false) {
    throw new Error('Unexpected response from usage API');
  }
  if ('data' in obj && obj.data !== undefined && obj.data !== null) {
    return obj.data;
  }
  return raw;
}

function normalizeSummary(raw: Record<string, unknown>): SystemUsageAggregates {
  const parsed = SystemUsageAggregatesSchema.parse(raw);
  return {
    totalLibraries: parsed.totalLibraries,
    totalBranchesUsed: parsed.totalBranchesUsed,
    totalBranchesLimit: parsed.totalBranchesLimit,
    totalAdminsUsed: parsed.totalAdminsUsed,
    totalAdminsLimit: parsed.totalAdminsLimit,
    totalStaffUsed: parsed.totalStaffUsed,
    totalStaffLimit: parsed.totalStaffLimit,
    totalMembersUsed: parsed.totalMembersUsed,
    totalMembersLimit: parsed.totalMembersLimit,
    totalSeatsUsed: parsed.totalSeatsUsed ?? 0,
    totalSeatsLimit: parsed.totalSeatsLimit ?? 0,
    totalLockersUsed: parsed.totalLockersUsed ?? 0,
    totalLockersLimit: parsed.totalLockersLimit ?? 0,
    totalStorageGbUsed: parsed.totalStorageGbUsed ?? parsed.totalStorageUsedGb ?? 0,
    totalStorageGbLimit: parsed.totalStorageGbLimit ?? parsed.totalStorageLimitGb ?? 0,
    totalFilesUploaded: parsed.totalFilesUploaded,
    totalSmsSent: parsed.totalSmsSent,
    totalSmsLimit: parsed.totalSmsLimit,
    totalWhatsappSent: parsed.totalWhatsappSent,
    totalWhatsappLimit: parsed.totalWhatsappLimit,
    totalEmailsSent: parsed.totalEmailsSent,
    totalEmailsLimit: parsed.totalEmailsLimit,
    totalApiCallsMonthly: parsed.totalApiCallsMonthly,
    totalBackupsHealthyCount: parsed.totalBackupsHealthyCount,
    exceededLibrariesCount: parsed.exceededLibrariesCount ?? parsed.exceededCount ?? 0,
    pendingRequestsCount: parsed.pendingRequestsCount ?? parsed.pendingQuotaRequestsCount ?? 0,
  };
}

export async function fetchUsageOverviewList(
  filters: UsageOverviewListQuery = {},
): Promise<UsageOverviewListResult> {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.planTier && filters.planTier !== 'ALL') params.set('planTier', filters.planTier);
  if (filters.severity && filters.severity !== 'ALL') params.set('severity', filters.severity);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));

  const query = params.toString();
  const url = `${SUPERADMIN_USAGE_OVERVIEW_API.list}${query ? `?${query}` : ''}`;
  const raw = await apiFetch<unknown>(url);
  const unwrapped = unwrapEnvelope(raw);

  if (Array.isArray(unwrapped)) {
    const items = unwrapped.map((item) => LibraryUsageRecordSchema.parse(item)) as unknown as LibraryUsageRecord[];
    return {
      items,
      total: items.length,
      page: filters.page ?? 1,
      limit: filters.limit ?? (items.length || 10),
    };
  }

  const parsed = UsageOverviewListEnvelopeSchema.safeParse(unwrapped);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Unexpected response from usage API');
  }
  return {
    items: parsed.data.items as unknown as LibraryUsageRecord[],
    total: parsed.data.total ?? parsed.data.items.length,
    page: parsed.data.page ?? filters.page ?? 1,
    limit: parsed.data.limit ?? filters.limit ?? 10,
    summary: parsed.data.summary ? normalizeSummary(parsed.data.summary) : undefined,
  };
}

export async function fetchSystemUsageSummary(): Promise<SystemUsageAggregates> {
  const raw = await apiFetch<unknown>(SUPERADMIN_USAGE_OVERVIEW_API.summary);
  const unwrapped = unwrapEnvelope(raw);
  const wrapped = UsageOverviewSummaryEnvelopeSchema.safeParse(unwrapped);
  if (wrapped.success) {
    return normalizeSummary(wrapped.data.summary);
  }
  if (unwrapped && typeof unwrapped === 'object' && !Array.isArray(unwrapped)) {
    return normalizeSummary(unwrapped as Record<string, unknown>);
  }
  throw new Error('Unexpected response from usage summary API');
}

export async function fetchLibraryUsageDetailById(
  libraryId: string,
): Promise<LibraryUsageRecord> {
  const raw = await apiFetch<unknown>(SUPERADMIN_USAGE_OVERVIEW_API.detail(libraryId));
  const unwrapped = unwrapEnvelope(raw);
  const wrapped = UsageOverviewDetailEnvelopeSchema.safeParse(unwrapped);
  if (wrapped.success) {
    return wrapped.data.library as unknown as LibraryUsageRecord;
  }
  const direct = LibraryUsageRecordSchema.safeParse(unwrapped);
  if (direct.success) {
    return direct.data as unknown as LibraryUsageRecord;
  }
  throw new Error('Unexpected response from library usage detail API');
}
