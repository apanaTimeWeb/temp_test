import { StatusCodes } from 'http-status-codes';

import { MANAGER_NAVIGATION_NAVIGATION_API } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import {
  ManagerNavigationNotificationsPayloadSchema,
  ManagerPortalEntitlementsPayloadSchema,
  type ManagerNavigationNotificationRawItem,
  type ManagerPortalEntitlementsPayload,
} from '@/app/frontend_manager/manager_navigation/navigation/schemas/manager_navigation_navigation.schemas';
import type { ApiResponse } from '@/lib/api';
import { apiFetch } from '@/lib/api';

const HTTP_STATUS_UNPROCESSABLE = StatusCodes.UNPROCESSABLE_ENTITY;

/** Fetches header notifications from the live backend and validates payload shape with Zod. */
export async function fetchManagerHeaderNotifications(): Promise<
  ApiResponse<ManagerNavigationNotificationRawItem[]>
> {
  const res = await apiFetch<unknown>(MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_LIST, {
    method: 'GET',
  });
  if (!res.success) return res;

  const parsed = ManagerNavigationNotificationsPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    return {
      success: false,
      message: 'Unexpected response format from navigation service.',
      data: null,
      error: 'INVALID_RESPONSE_SHAPE',
      errorCode: 'MANAGER_NAVIGATION.NOTIFICATIONS.INVALID_SCHEMA',
      statusCode: HTTP_STATUS_UNPROCESSABLE,
      requestId: res.requestId,
    };
  }

  const items = Array.isArray(parsed.data) ? parsed.data : parsed.data.items;
  return { ...res, data: items };
}

/** Marks a single header notification as read with mandatory idempotency key. */
export async function markManagerHeaderNotificationRead(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATION_READ(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({}),
  });
}

export interface ManagerNavigationProfileDto {
  userName?: string;
  userEmail?: string;
  libraryName?: string;
  branchLabel?: string;
  tenantId?: string;
  branchId?: string | null;
  userId?: string;
}

/** Fetches active branch-scoped manager feature/submodule entitlements from the live backend. */
export async function fetchManagerFeatureEntitlements(): Promise<
  ApiResponse<ManagerPortalEntitlementsPayload>
> {
  const res = await apiFetch<unknown>(MANAGER_NAVIGATION_NAVIGATION_API.ENTITLEMENTS, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerPortalEntitlementsPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    return {
      success: false,
      message: 'Unexpected entitlements response format from navigation service.',
      data: null,
      error: 'INVALID_RESPONSE_SHAPE',
      errorCode: 'MANAGER_NAVIGATION.ENTITLEMENTS.INVALID_SCHEMA',
      statusCode: HTTP_STATUS_UNPROCESSABLE,
      requestId: res.requestId,
    };
  }
  return { ...res, data: parsed.data };
}

/** Fetches active manager session profile metadata from the live backend. */
export async function fetchManagerHeaderProfile(): Promise<ApiResponse<ManagerNavigationProfileDto>> {
  return apiFetch<ManagerNavigationProfileDto>(MANAGER_NAVIGATION_NAVIGATION_API.PROFILE, {
    method: 'GET',
  });
}

/** Marks all header notifications as read with mandatory idempotency key. */
export async function markAllManagerHeaderNotificationsRead(
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_CLEAR_ALL, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({}),
  });
}
