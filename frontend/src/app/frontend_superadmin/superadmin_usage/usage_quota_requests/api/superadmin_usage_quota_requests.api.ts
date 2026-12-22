// api/superadmin_usage_quota_requests.api.ts
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_API } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/config/superadmin_usage_quota_requests.url_config';
import type {
  QuotaUpgradeRequestRecord,
  QuotaRequestsKpis,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';
import {
  ApproveQuotaRequestSchema,
  QuotaRequestsKpisResponseSchema,
  QuotaRequestsListEnvelopeSchema,
  QuotaUpgradeRequestRecordSchema,
  RejectQuotaRequestSchema,
  type ApproveQuotaRequestFormValues,
  type RejectQuotaRequestFormValues,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/schemas/SuperadminUsageQuotaRequestsSchemas';

export interface FetchQuotaRequestsListParams {
  search?: string;
  status?: string;
  resourceType?: string;
  page?: number;
  limit?: number;
}

export interface FetchQuotaRequestsListResult {
  items: QuotaUpgradeRequestRecord[];
  total: number;
  page: number;
  limit: number;
  summary?: QuotaRequestsKpis;
}

function unwrapEnvelope(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const obj = raw as Record<string, unknown>;
  if ('success' in obj && obj.success === false) {
    throw Object.assign(new Error('Unexpected response from quota requests API'), {
      statusCode: typeof obj.statusCode === 'number' ? obj.statusCode : undefined,
      errorCode: typeof obj.errorCode === 'string' ? obj.errorCode : undefined,
    });
  }
  if ('data' in obj && obj.data !== undefined && obj.data !== null) {
    return obj.data;
  }
  return raw;
}

function normalizeRecord(raw: unknown): QuotaUpgradeRequestRecord {
  const parsed = QuotaUpgradeRequestRecordSchema.parse(raw);
  return {
    ...parsed,
    submittedAt: parsed.submittedAt ?? parsed.requestedAt ?? '',
  };
}

function normalizeKpis(raw: unknown): QuotaRequestsKpis {
  const parsed = QuotaRequestsKpisResponseSchema.parse(raw);
  return {
    totalRequests: parsed.totalRequests,
    pendingReviewCount: parsed.pendingReviewCount ?? parsed.pendingCount ?? 0,
    approvedCount: parsed.approvedCount,
    rejectedCount: parsed.rejectedCount,
    branchExpansionRequestsCount: parsed.branchExpansionRequestsCount,
  };
}

export async function fetchQuotaRequestsList(
  filters: FetchQuotaRequestsListParams = {},
): Promise<FetchQuotaRequestsListResult> {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.status && filters.status !== 'ALL') params.set('status', filters.status);
  if (filters.resourceType && filters.resourceType !== 'ALL') {
    params.set('resourceType', filters.resourceType);
  }
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));

  const query = params.toString();
  const raw = await apiFetch<unknown>(
    `${SUPERADMIN_USAGE_QUOTA_REQUESTS_API.list}${query ? `?${query}` : ''}`,
  );
  const unwrapped = unwrapEnvelope(raw);

  if (Array.isArray(unwrapped)) {
    const items = unwrapped.map((item) => normalizeRecord(item));
    return {
      items,
      total: items.length,
      page: filters.page ?? 1,
      limit: filters.limit ?? (items.length || 10),
    };
  }

  const parsed = QuotaRequestsListEnvelopeSchema.safeParse(unwrapped);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Unexpected response from usage API');
  }
  return {
    items: parsed.data.items.map((item) => normalizeRecord(item)),
    total: parsed.data.total ?? parsed.data.items.length,
    page: parsed.data.page ?? filters.page ?? 1,
    limit: parsed.data.limit ?? filters.limit ?? 10,
    summary: parsed.data.summary ? normalizeKpis(parsed.data.summary) : undefined,
  };
}

export async function fetchQuotaRequestsKpis(): Promise<QuotaRequestsKpis> {
  const raw = await apiFetch<unknown>(SUPERADMIN_USAGE_QUOTA_REQUESTS_API.kpis);
  return normalizeKpis(unwrapEnvelope(raw));
}

export async function approveQuotaRequestApi(
  payload: ApproveQuotaRequestFormValues,
  idempotencyKey?: string,
): Promise<QuotaUpgradeRequestRecord> {
  const validated = ApproveQuotaRequestSchema.parse(payload);
  const raw = await apiFetch<unknown>(
    SUPERADMIN_USAGE_QUOTA_REQUESTS_API.approve(validated.requestId),
    {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
      body: JSON.stringify(validated),
    },
  );
  return normalizeRecord(unwrapEnvelope(raw));
}

export async function rejectQuotaRequestApi(
  payload: RejectQuotaRequestFormValues,
  idempotencyKey?: string,
): Promise<QuotaUpgradeRequestRecord> {
  const validated = RejectQuotaRequestSchema.parse(payload);
  const raw = await apiFetch<unknown>(
    SUPERADMIN_USAGE_QUOTA_REQUESTS_API.reject(validated.requestId),
    {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
      body: JSON.stringify(validated),
    },
  );
  return normalizeRecord(unwrapEnvelope(raw));
}
