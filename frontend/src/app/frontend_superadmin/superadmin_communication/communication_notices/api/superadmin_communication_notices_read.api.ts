// FLOW: Feature caller -> superadmin_communication/communication_notices/api/superadmin_communication_notices_read.api.ts -> canonical URL contract and host transport boundary -> typed result/error handling.
/** Responsibility: Communication Notices read/write API boundary; owns only the notices resource. */
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractCommunicationNoticesArray } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesEnvelope';
import { parseSuperadminCommunicationNoticesApiResponse } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesApiResponse';
import { SUPERADMIN_COMMUNICATION_NOTICES_API as __SUPERADMIN_COMMUNICATION_NOTICES_API } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/config/superadmin_communication_notices.url_config';
import {
  SuperadminCommunicationMutationEnvelopeSchema,
  SuperadminCommunicationNoticeDeleteResponseSchema,
  SuperadminCommunicationNoticeResponseSchema,
  SuperadminCommunicationNoticesResponseSchema,
  SuperadminCommunicationTargetLibrariesResponseSchema,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notices/schemas/SuperadminCommunicationNoticesSchema';
import type {
  SuperadminCommunicationNotice,
  SuperadminCommunicationNoticeAudienceScope,
  SuperadminCommunicationNoticeDeliveryChannel,
  SuperadminCommunicationNoticePriority,
  SuperadminCommunicationNoticeTargetRole,
  SuperadminCommunicationTargetLibrary,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesTypes';

export interface SuperadminCommunicationNoticeMutationPayload {
  title?: string;
  message?: string;
  validTill?: string;
  priority?: SuperadminCommunicationNoticePriority;
  category?: string;
  targetLibrariesCount?: number;
  audienceScope?: SuperadminCommunicationNoticeAudienceScope;
  targetLibraryIds?: string[];
  targetRoles?: SuperadminCommunicationNoticeTargetRole[];
  deliveryChannels?: SuperadminCommunicationNoticeDeliveryChannel[];
}

const DEFAULT_NOTICE_TZ = 'Asia/Kolkata';

export function resolveNoticeTodayIst(now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: DEFAULT_NOTICE_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

function SuperadminCommunicationDateOnly(value: string | undefined, fallback = ''): string {
  if (!value) return fallback;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return value.trim();
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? resolveNoticeTodayIst(date) : fallback;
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

/** Fetches and runtime-validates communication notices using IST date parity with backend/Admin/Manager. */
export async function fetchSuperadminCommunicationNotices(): Promise<SuperadminCommunicationNotice[]> {
  const payload: unknown = await apiFetch(__SUPERADMIN_COMMUNICATION_NOTICES_API.NOTICES_LIST);
  const unwrapped = extractCommunicationNoticesArray(payload);
  const rows = unwrapped
    ? SuperadminCommunicationNoticesResponseSchema.parse(unwrapped)
    : parseSuperadminCommunicationNoticesApiResponse(payload, (data) => SuperadminCommunicationNoticesResponseSchema.parse(data));
  const todayIst = resolveNoticeTodayIst();
  return rows.map((item) => {
    const validTill = SuperadminCommunicationDateOnly(item.validTill);
    const statusUpper = String(item.status ?? '').toUpperCase();
    const isActive = statusUpper === 'ACTIVE'
      ? true
      : statusUpper === 'EXPIRED'
        ? false
        : validTill.length === 10 && validTill >= todayIst;
    const postedByName = typeof item.postedByName === 'string' && item.postedByName.trim()
      ? item.postedByName.trim()
      : undefined;
    return {
      id: item.id,
      title: item.title ?? '',
      message: item.message ?? '',
      priority: item.priority ?? 'STANDARD',
      category: item.category?.trim() || 'Operational Bulletin',
      postedBy: typeof item.postedBy === 'string' ? item.postedBy : '',
      ...(postedByName !== undefined ? { postedByName } : {}),
      postedDate: SuperadminCommunicationDateOnly(item.createdAt),
      validTill,
      status: isActive ? 'Active' : 'Expired',
      targetLibrariesCount: typeof item.targetLibrariesCount === 'number' ? item.targetLibrariesCount : 0,
      audienceScope: item.audienceScope ?? 'ALL_LIBRARIES',
      targetLibraryIds: Array.isArray(item.targetLibraryIds) ? item.targetLibraryIds : [],
      targetRoles: Array.isArray(item.targetRoles) && item.targetRoles.length > 0 ? item.targetRoles : ['ADMIN', 'MANAGER'],
      deliveryChannels: Array.isArray(item.deliveryChannels) && item.deliveryChannels.length > 0 ? item.deliveryChannels : ['IN_APP'],
      ...(typeof item.inAppBellSynced === 'boolean' ? { inAppBellSynced: item.inAppBellSynced } : {}),
    };
  });
}

/** Fetches registered libraries owned by communication-notices endpoint for recipient targeting. */
export async function fetchSuperadminCommunicationTargetLibraries(): Promise<SuperadminCommunicationTargetLibrary[]> {
  const payload: unknown = await apiFetch(__SUPERADMIN_COMMUNICATION_NOTICES_API.NOTICE_TARGET_LIBRARIES);
  const unwrapped = extractCommunicationNoticesArray(payload);
  const rows = unwrapped
    ? SuperadminCommunicationTargetLibrariesResponseSchema.parse(unwrapped)
    : parseSuperadminCommunicationNoticesApiResponse(payload, (data) => SuperadminCommunicationTargetLibrariesResponseSchema.parse(data));
  return rows.map((item) => ({
    id: item.id,
    name: item.name,
    code: item.code ?? '',
    city: item.city ?? '',
    status: item.status ?? 'ACTIVE',
  }));
}

export async function createSuperadminCommunicationNotice(
  payload: SuperadminCommunicationNoticeMutationPayload & { title: string; message: string; validTill: string },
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
  payload: SuperadminCommunicationNoticeMutationPayload,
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
