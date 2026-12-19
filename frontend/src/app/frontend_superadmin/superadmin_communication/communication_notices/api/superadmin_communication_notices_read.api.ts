// FLOW: Feature caller -> superadmin_communication/communication_notices/api/superadmin_communication_notices_read.api.ts -> canonical URL contract and host transport boundary -> typed result/error handling; live transport is supplied by the host.
/** Responsibility: Communication Notices read API boundary; owns only the notices resource. */
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractCommunicationNoticesArray } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesEnvelope';
import { parseSuperadminCommunicationNoticesApiResponse } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesApiResponse';
import { SUPERADMIN_COMMUNICATION_NOTICES_API as __SUPERADMIN_COMMUNICATION_NOTICES_API } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/config/superadmin_communication_notices.url_config';
import {
  SuperadminCommunicationMutationEnvelopeSchema,
  SuperadminCommunicationNoticeDeleteResponseSchema,
  SuperadminCommunicationNoticeResponseSchema,
  SuperadminCommunicationNoticesResponseSchema,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notices/schemas/SuperadminCommunicationNoticesSchema';
import type { SuperadminCommunicationNotice } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesTypes';

function SuperadminCommunicationDateOnly(value: string | undefined, fallback = ''): string {
  if (!value) return fallback;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return value.trim();
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : fallback;
}

function parseMutationResult<T>(payload: unknown, schema: { parse: (val: unknown) => T }): { success: true; message?: string; data: T } {
  const env = SuperadminCommunicationMutationEnvelopeSchema.safeParse(payload);
  if (env.success && env.data.success === false) {
    throw new Error(env.data.message || 'Communication notice operation failed');
  }
  const inner = env.success && env.data.data !== undefined ? env.data.data : payload;
  return {
    success: true,
    message: env.success ? env.data.message : undefined,
    data: schema.parse(inner),
  };
}

/** Fetches and runtime-validates the currently documented notice-list response. */
export async function fetchSuperadminCommunicationNotices(): Promise<SuperadminCommunicationNotice[]> {
  const payload: unknown = await apiFetch(__SUPERADMIN_COMMUNICATION_NOTICES_API.NOTICES_LIST);
  const unwrapped = extractCommunicationNoticesArray(payload);
  const rows = unwrapped
    ? SuperadminCommunicationNoticesResponseSchema.parse(unwrapped)
    : parseSuperadminCommunicationNoticesApiResponse(payload, (data) => SuperadminCommunicationNoticesResponseSchema.parse(data));
  const todayUtc = new Date().toISOString().slice(0, 10);
  return rows.map((item) => {
    const validTill = SuperadminCommunicationDateOnly(item.validTill);
    const isActive = validTill.length === 10 && validTill >= todayUtc;
    return {
      id: item.id,
      title: item.title ?? '',
      message: item.message ?? '',
      postedBy: typeof item.postedBy === 'string' ? item.postedBy : '',
      postedDate: SuperadminCommunicationDateOnly(item.createdAt),
      validTill,
      status: isActive ? 'Active' : 'Expired',
    };
  });
}

export async function createSuperadminCommunicationNotice(
  payload: { title: string; message: string; validTill: string; targetLibrariesCount?: number },
  idempotencyKey?: string,
) {
  const raw: unknown = await apiFetch(__SUPERADMIN_COMMUNICATION_NOTICES_API.NOTICES_LIST, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
  return parseMutationResult(raw, SuperadminCommunicationNoticeResponseSchema);
}

export async function updateSuperadminCommunicationNotice(
  id: string,
  payload: { title?: string; message?: string; validTill?: string; targetLibrariesCount?: number },
  idempotencyKey?: string,
) {
  const raw: unknown = await apiFetch(__SUPERADMIN_COMMUNICATION_NOTICES_API.NOTICE_DETAIL(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
  return parseMutationResult(raw, SuperadminCommunicationNoticeResponseSchema);
}

export async function deleteSuperadminCommunicationNotice(id: string, idempotencyKey?: string) {
  const raw: unknown = await apiFetch(__SUPERADMIN_COMMUNICATION_NOTICES_API.NOTICE_DETAIL(id), {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  return parseMutationResult(raw, SuperadminCommunicationNoticeDeleteResponseSchema);
}

export async function broadcastSuperadminCommunicationNotice(id: string, idempotencyKey?: string) {
  const raw: unknown = await apiFetch(__SUPERADMIN_COMMUNICATION_NOTICES_API.NOTICE_BROADCAST(id), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  return parseMutationResult(raw, SuperadminCommunicationNoticeResponseSchema);
}
