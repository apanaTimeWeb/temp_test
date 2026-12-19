// RESPONSIBILITY: Typed API client for superadmin_navigation/navigation_shell wired 1:1 to /api/v1/superadmin/navigation/shell.
// FLOW: Shell hook/components -> superadmin_navigation_shell.api.ts -> apiFetch -> SuperadminNavigationShell controllers
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { extractShellObject } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/utils/SuperadminNavigationShellEnvelope';
import { SUPERADMIN_NAVIGATION_SHELL_API } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_shell.url_config';
import {
  NavigationShellAlertsListSchema,
  NavigationShellContextSchema,
  NavigationShellMarkAllReadSchema,
  NavigationShellMarkReadSchema,
  NavigationShellPreferencesSchema,
  NavigationShellSignOutSchema,
  type NavigationShellAlertsListPayload,
  type NavigationShellContextPayload,
} from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/schemas/SuperadminNavigationShellSchema';
import type { SuperadminNavigationDensity } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/utils/SuperadminNavigationShellDensityStorage';

export const SUPERADMINNAVIGATIONSHELL_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_NAVIGATION_SHELL',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_NAVIGATION_SHELL_API,
} as const;

export async function fetchNavigationShellContext(): Promise<NavigationShellContextPayload> {
  const res = await apiFetch<ApiResponse<unknown>>(SUPERADMIN_NAVIGATION_SHELL_API.context, {
    method: 'GET',
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load navigation shell context.');
  }
  const obj = extractShellObject(res);
  const parsed = NavigationShellContextSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid navigation shell context payload from server.');
  }
  return parsed.data;
}

export async function fetchNavigationShellAlerts(
  page = 1,
  limit = 20,
): Promise<NavigationShellAlertsListPayload> {
  const query = `?page=${encodeURIComponent(String(page))}&limit=${encodeURIComponent(String(limit))}`;
  const res = await apiFetch<ApiResponse<unknown>>(`${SUPERADMIN_NAVIGATION_SHELL_API.alerts}${query}`, {
    method: 'GET',
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load platform alerts.');
  }
  const obj = extractShellObject(res);
  const parsed = NavigationShellAlertsListSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid navigation alerts payload from server.');
  }
  return parsed.data;
}

export async function updateNavigationShellPreferences(
  density: SuperadminNavigationDensity,
  idempotencyKey: string = createIdempotencyKey(),
): Promise<{ actorId: string; density: SuperadminNavigationDensity }> {
  const res = await apiFetch<ApiResponse<unknown>>(SUPERADMIN_NAVIGATION_SHELL_API.preferences, {
    method: 'PATCH',
    body: JSON.stringify({ density }),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to save display density preference.');
  }
  const obj = extractShellObject(res);
  const parsed = NavigationShellPreferencesSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid preferences response payload.');
  }
  return parsed.data;
}

export async function markNavigationShellAlertRead(
  alertId: string,
  idempotencyKey: string = createIdempotencyKey(),
): Promise<{ id: string; unread: false }> {
  const res = await apiFetch<ApiResponse<unknown>>(SUPERADMIN_NAVIGATION_SHELL_API.markAlertRead(alertId), {
    method: 'PATCH',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to mark alert as read.');
  }
  const obj = extractShellObject(res);
  const parsed = NavigationShellMarkReadSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid mark-read response payload.');
  }
  return parsed.data;
}

export async function markAllNavigationShellAlertsRead(
  idempotencyKey: string = createIdempotencyKey(),
): Promise<{ markedCount: number }> {
  const res = await apiFetch<ApiResponse<unknown>>(SUPERADMIN_NAVIGATION_SHELL_API.markAllAlertsRead, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to mark all alerts as read.');
  }
  const obj = extractShellObject(res);
  const parsed = NavigationShellMarkAllReadSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid mark-all-read response payload.');
  }
  return parsed.data;
}

export async function signOutNavigationShell(
  idempotencyKey: string = createIdempotencyKey(),
): Promise<{ signedOut: true }> {
  const res = await apiFetch<ApiResponse<unknown>>(SUPERADMIN_NAVIGATION_SHELL_API.signOut, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to sign out.');
  }
  const obj = extractShellObject(res);
  const parsed = NavigationShellSignOutSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid sign-out response payload.');
  }
  return parsed.data;
}
