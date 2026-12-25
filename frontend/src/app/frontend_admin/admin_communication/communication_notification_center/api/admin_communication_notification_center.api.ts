import { ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_admin/admin_communication/communication_notification_center/config/admin_communication_notification_center.url_config';
import type { AdminCommunicationNotification } from '@/app/frontend_admin/admin_communication/communication_notification_center/types/AdminCommunicationNotificationCenterTypes';
import {
  formatAdminNotificationDateTime,
  isSafeAdminNotificationLink,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/AdminCommunicationNotificationCenterUtils';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { ApiResponseError, type ApiFailure } from '@/lib/apiSchema';
import { z } from 'zod';

function throwNotificationApiError(res: ApiFailure, fallback: string): never {
  throw new ApiResponseError(res.message || fallback, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
    validationErrors: res.validationErrors,
  });
}

const RawNotificationRowSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    branchId: z.string().nullable().optional(),
    branchName: z.string().nullable().optional(),
    title: z.string().nullable().optional(),
    message: z.string().nullable().optional(),
    category: z.string().nullable().optional(),
    priority: z.string().nullable().optional(),
    icon: z.string().nullable().optional(),
    actionLink: z.string().nullable().optional(),
    isRead: z.boolean().optional(),
    createdAt: z.string().nullable().optional(),
  })
  .passthrough();

const RawNotificationPayloadSchema = z.union([
  z.array(RawNotificationRowSchema),
  z.object({ items: z.array(RawNotificationRowSchema) }).passthrough(),
]);

export interface FetchAdminNotificationsResult {
  items: AdminCommunicationNotification[];
  unreadCount: number | null;
  total: number | null;
}

export async function fetchAdminNotificationsWithMeta(params?: {
  branchId?: string;
  category?: string;
  search?: string;
  limit?: number;
}): Promise<FetchAdminNotificationsResult> {
  const sp = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    sp.set('branchId', params.branchId);
  }
  if (params?.category && params.category !== 'All' && params.category !== 'High Only') {
    sp.set('category', params.category);
  }
  if (params?.category === 'High Only') {
    sp.set('highOnly', 'true');
  }
  if (params?.search?.trim()) {
    sp.set('search', params.search.trim());
  }
  const limit = params?.limit ?? 100;
  const fetchOne = async (page: number) => {
    const pSp = new URLSearchParams(sp);
    pSp.set('page', String(page));
    pSp.set('limit', String(limit));
    const res = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}?${pSp.toString()}`, { method: 'GET' });
    if (!res.success) throwNotificationApiError(res, 'Failed to load notifications');
    const parsed = RawNotificationPayloadSchema.safeParse(res.data);
    if (!parsed.success) throw new Error('Invalid notifications payload returned from server.');
    return { rows: Array.isArray(parsed.data) ? parsed.data : parsed.data.items, meta: res.meta };
  };
  const first = await fetchOne(1);
  const byId = new Map<string, (typeof first.rows)[number]>();
  first.rows.forEach((r, i) => byId.set(String(r.id ?? `0-${i}`), r));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  for (let p = 2; p <= totalPages; p++) {
    const next = await fetchOne(p);
    next.rows.forEach((r, i) => byId.set(String(r.id ?? `${p}-${i}`), r));
  }
  const rows = Array.from(byId.values());
  const rawMeta = first.meta as { unreadCount?: unknown; total?: unknown } | undefined;
  const unreadCount = typeof rawMeta?.unreadCount === 'number' && Number.isFinite(rawMeta.unreadCount) && rawMeta.unreadCount >= 0
    ? Math.trunc(rawMeta.unreadCount)
    : null;
  const total = typeof rawMeta?.total === 'number' && Number.isFinite(rawMeta.total) && rawMeta.total >= 0
    ? Math.trunc(rawMeta.total)
    : null;
  const items: AdminCommunicationNotification[] = rows.map((r) => {
    const catRaw = String(r.category ?? '').trim();
    const catUpper = catRaw.toUpperCase();
    const category: AdminCommunicationNotification['category'] =
      catRaw === 'Finance' || catRaw === 'CRM' || catRaw === 'Operations' || catRaw === 'Attendance' || catRaw === 'General' || catRaw === 'Platform Notice'
        ? catRaw
        : catUpper === 'FINANCE' ? 'Finance'
          : catUpper === 'CRM' ? 'CRM'
            : catUpper === 'OPERATIONS' ? 'Operations'
              : catUpper === 'ATTENDANCE' ? 'Attendance'
                : catUpper === 'PLATFORM NOTICE' || catUpper === 'PLATFORM' ? 'Platform Notice'
                  : 'General';
    const prio = String(r.priority ?? 'MEDIUM').toUpperCase();
    const priority: AdminCommunicationNotification['priority'] = prio === 'URGENT' ? 'Urgent' : prio === 'HIGH' ? 'High' : prio === 'LOW' ? 'Low' : 'Medium';
    const rawLink = typeof r.actionLink === 'string' ? r.actionLink.trim() : '';
    const safeLink = rawLink && isSafeAdminNotificationLink(rawLink) ? rawLink : '';
    return {
      id: String(r.id ?? ''),
      branchId: r.branchId ? String(r.branchId) : undefined,
      category,
      icon: String(r.icon ?? 'bell'),
      titleText: String(r.title ?? '').trim() || 'Notification',
      descriptionText: String(r.message ?? ''),
      timeText: formatAdminNotificationDateTime(r.createdAt),
      priority,
      link: safeLink,
      read: Boolean(r.isRead),
      branch: r.branchName ? String(r.branchName) : undefined,
    };
  });
  return { items, unreadCount, total };
}

export async function fetchAdminNotifications(params?: {
  branchId?: string;
  category?: string;
  search?: string;
  limit?: number;
}): Promise<AdminCommunicationNotification[]> {
  return (await fetchAdminNotificationsWithMeta(params)).items;
}

export async function markAllAdminNotificationsRead(branchId?: string, idempotencyKey?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_ALL_READ}${qs}`, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  if (!res.success) throwNotificationApiError(res, 'Failed to mark all notifications as read');
  return res.data;
}

export async function markAdminNotificationRead(id: string, idempotencyKey?: string) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  if (!res.success) throwNotificationApiError(res, 'Failed to mark notification as read');
  return res.data;
}

export async function dismissAdminNotification(id: string, idempotencyKey?: string) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.DISMISS(id), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  if (!res.success) throwNotificationApiError(res, 'Failed to dismiss notification');
  return res.data;
}
