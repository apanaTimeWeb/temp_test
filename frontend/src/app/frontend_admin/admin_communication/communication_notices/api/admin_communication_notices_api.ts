import { ADMIN_COMMUNICATION_NOTICES_API } from '@/app/frontend_admin/admin_communication/communication_notices/config/admin_communication_notices.url_config';
import { AdminCommunicationNoticeListSchema } from '@/app/frontend_admin/admin_communication/communication_notices/schemas/AdminCommunicationNoticesSchema';
import type { NoticePriority } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import { apiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { ApiResponseError, normalizeArrayEnvelope, parseApiResponseData } from '@/lib/apiSchema';

function throwNoticeApiError(res: unknown, fallback: string): void {
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    const fail = res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string };
    throw new ApiResponseError(fail.message || fallback, {
      errorCode: fail.errorCode,
      statusCode: fail.statusCode,
      requestId: fail.requestId,
    });
  }
}

export interface FetchAdminCommunicationNoticesParams {
  branchId?: string;
  priority?: NoticePriority;
  activeOnly?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export async function fetchAdminCommunicationNotices(params?: FetchAdminCommunicationNoticesParams) {
  const limit = params?.limit ?? 100;
  const fetchOne = async (page: number) => {
    const qs = new URLSearchParams();
    if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') qs.set('branchId', params.branchId);
    if (params?.priority) qs.set('priority', params.priority);
    if (params?.activeOnly !== undefined) qs.set('activeOnly', params.activeOnly ? 'true' : 'false');
    if (params?.search?.trim()) qs.set('search', params.search.trim());
    qs.set('page', String(page));
    qs.set('limit', String(limit));
    const payload = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_NOTICES_API.LIST}?${qs.toString()}`);
    const meta = payload && typeof payload === 'object' && 'meta' in payload ? (payload as { meta?: { total?: number; totalPages?: number } }).meta : undefined;
    return { items: parseApiResponseData(normalizeArrayEnvelope(payload), AdminCommunicationNoticeListSchema), meta };
  };
  if (params?.page && params.page > 0) return (await fetchOne(params.page)).items;
  const first = await fetchOne(1);
  const byId = new Map(first.items.map((r) => [String(r.id), r]));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  for (let p = 2; p <= totalPages; p++) for (const r of (await fetchOne(p)).items) byId.set(String(r.id), r);
  return Array.from(byId.values());
}

export async function createAdminCommunicationNotice(
  body: {
    branchId?: string;
    audienceScope?: 'ALL_BRANCHES' | 'SINGLE_BRANCH';
    title: string;
    message: string;
    validTill: string;
    priority?: NoticePriority;
    channels?: string[];
  },
  idempotencyKey?: string,
) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_NOTICES_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  throwNoticeApiError(res, 'Failed to create notice');
  return res;
}

export async function updateAdminCommunicationNotice(
  id: string,
  body: {
    branchId?: string;
    audienceScope?: 'ALL_BRANCHES' | 'SINGLE_BRANCH';
    title?: string;
    message?: string;
    validTill?: string;
    priority?: NoticePriority;
    channels?: string[];
  },
  idempotencyKey?: string,
) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_NOTICES_API.UPDATE(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  throwNoticeApiError(res, 'Failed to update notice');
  return res;
}

export async function broadcastAdminCommunicationNotice(id: string, idempotencyKey?: string) {
  const res = await apiFetch<{
    success?: boolean;
    message?: string;
    data?: { id: string; title: string; recipientCount: number; channels: readonly string[]; broadcastedAt: string };
  }>(ADMIN_COMMUNICATION_NOTICES_API.BROADCAST(id), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  throwNoticeApiError(res, 'Failed to broadcast notice');
  return res;
}

export async function markAdminNoticeRead(id: string, idempotencyKey?: string) {
  const res = await apiFetch<{
    success?: boolean;
    message?: string;
    data?: { id?: string; noticeId?: string; readAt?: string; readCount?: number };
  }>(ADMIN_COMMUNICATION_NOTICES_API.READ(id), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  throwNoticeApiError(res, 'Failed to mark notice as read');
  return res;
}

export async function deleteAdminCommunicationNotice(id: string, idempotencyKey?: string) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_NOTICES_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  throwNoticeApiError(res, 'Failed to delete notice');
  return res;
}
