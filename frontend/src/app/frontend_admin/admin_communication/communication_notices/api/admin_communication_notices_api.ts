import { ADMIN_COMMUNICATION_NOTICES_API } from '@/app/frontend_admin/admin_communication/communication_notices/config/admin_communication_notices.url_config';
import { AdminCommunicationNoticeListSchema } from '@/app/frontend_admin/admin_communication/communication_notices/schemas/AdminCommunicationNoticesSchema';
import { apiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { normalizeArrayEnvelope, parseApiResponseData } from '@/lib/apiSchema';

export async function fetchAdminCommunicationNotices(params?: { branchId?: string }) {
  const qs = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    qs.set('branchId', params.branchId);
  }
  const url = qs.toString()
    ? `${ADMIN_COMMUNICATION_NOTICES_API.LIST}?${qs.toString()}`
    : ADMIN_COMMUNICATION_NOTICES_API.LIST;
  const payload = await apiFetch<unknown>(url);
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
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_NOTICES_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    throw new Error((res as { message?: string }).message || 'Failed to create notice');
  }
  return res;
}

export async function updateAdminCommunicationNotice(
  id: string,
  body: {
    branchId?: string;
    title?: string;
    message?: string;
    validTill?: string;
    priority?: 'STANDARD' | 'IMPORTANT' | 'URGENT';
    channels?: string[];
  },
  idempotencyKey?: string,
) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_NOTICES_API.UPDATE(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    throw new Error((res as { message?: string }).message || 'Failed to update notice');
  }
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
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    throw new Error((res as { message?: string }).message || 'Failed to broadcast notice');
  }
  return res;
}

export async function deleteAdminCommunicationNotice(id: string, idempotencyKey?: string) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_NOTICES_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    throw new Error((res as { message?: string }).message || 'Failed to delete notice');
  }
  return res;
}
