import { ADMIN_COMMUNICATION_URLS } from "@/app/frontend_admin/admin_communication/communication_notices/config/admin_communication_notices.url_config";
import { AdminCommunicationNoticeListSchema } from "@/app/frontend_admin/admin_communication/communication_notices/schemas/AdminCommunicationNoticesSchema";
import { apiFetch, createIdempotencyKey } from "@/app/frontend_admin/lib/api";
import { parseApiResponseData, normalizeArrayEnvelope } from "@/lib/apiSchema";

export async function fetchAdminCommunicationNotices() {
  const payload = await apiFetch<unknown>(ADMIN_COMMUNICATION_URLS.NOTICES);
  return parseApiResponseData(normalizeArrayEnvelope(payload), AdminCommunicationNoticeListSchema);
}

export async function createAdminCommunicationNotice(
  body: {
    branchId: string;
    title: string;
    message: string;
    validTill: string;
    priority?: 'STANDARD' | 'IMPORTANT' | 'URGENT';
    channels?: string[];
  },
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(ADMIN_COMMUNICATION_URLS.NOTICES, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function deleteAdminCommunicationNotice(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(`${ADMIN_COMMUNICATION_URLS.NOTICES}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}

/** Stable query-key namespace for admin_communication_notices; declaration does not imply a live query is wired. */
export const adminCommunicationNoticesQueryKeys = {
  all: ['admin_communication_notices'] as const,
  lists: () => [...adminCommunicationNoticesQueryKeys.all, 'lists'] as const,
  list: (filters: Readonly<Record<string, unknown>> = {}) => [...adminCommunicationNoticesQueryKeys.lists(), filters] as const,
  details: () => [...adminCommunicationNoticesQueryKeys.all, 'details'] as const,
  detail: (id: string) => [...adminCommunicationNoticesQueryKeys.details(), id] as const,
} as const;
