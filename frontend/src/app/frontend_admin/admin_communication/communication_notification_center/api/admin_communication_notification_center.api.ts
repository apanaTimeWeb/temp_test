import {
  ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API,
  ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/config/admin_communication_notification_center.url_config';
import type { AdminCommunicationNotification } from '@/app/frontend_admin/admin_communication/communication_notification_center/types/AdminCommunicationNotificationCenterTypes';
import { isSafeAdminNotificationLink } from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/AdminCommunicationNotificationCenterUtils';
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

export async function fetchAdminNotifications(params?: {
  branchId?: string;
  category?: string;
  search?: string;
  limit?: number;
}): Promise<AdminCommunicationNotification[]> {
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
  sp.set('limit', String(params?.limit ?? 100));
  const qs = sp.toString() ? `?${sp.toString()}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}${qs}`, { method: 'GET' });
  if (!res.success) throwNotificationApiError(res, 'Failed to load notifications');

  const parsed = RawNotificationPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    throw new Error('Invalid notifications payload returned from server.');
  }

  const rows = Array.isArray(parsed.data) ? parsed.data : parsed.data.items;
  return rows.map((r) => {
    const catRaw = String(r.category ?? 'Operations');
    const category =
      catRaw === 'Finance' || catRaw === 'CRM' || catRaw === 'Operations' || catRaw === 'Attendance'
        ? catRaw
        : 'Operations';
    const prio = String(r.priority ?? 'MEDIUM').toUpperCase();
    const rawLink = typeof r.actionLink === 'string' ? r.actionLink.trim() : '';
    const safeLink = !rawLink
      ? ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES.DASHBOARD_OVERVIEW
      : isSafeAdminNotificationLink(rawLink)
        ? rawLink
        : '';
    return {
      id: String(r.id ?? ''),
      branchId: r.branchId ? String(r.branchId) : undefined,
      category,
      icon: String(r.icon ?? 'bell'),
      titleText: String(r.title ?? '').trim() || 'Notification',
      descriptionText: String(r.message ?? ''),
      timeText: String(r.createdAt ?? '').slice(0, 10) || '—',
      priority: prio === 'HIGH' || prio === 'URGENT' ? 'High' : 'Medium',
      link: safeLink,
      read: Boolean(r.isRead),
      branch: r.branchName ? String(r.branchName) : undefined,
    };
  });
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
