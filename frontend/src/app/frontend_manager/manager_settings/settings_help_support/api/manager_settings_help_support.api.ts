import { MANAGER_SETTINGS_HELP_SUPPORT_API } from '@/app/frontend_manager/manager_settings/settings_help_support/config/manager_settings_help_support.url_config';
import {
  ManagerSettingsHelpSupportAnnouncementsListSchema,
  ManagerSettingsHelpSupportSystemStatusSchema,
  ManagerSettingsHelpSupportTicketCreateResponseSchema,
  ManagerSettingsHelpSupportTicketDetailSchema,
  ManagerSettingsHelpSupportTicketsListSchema,
} from '@/app/frontend_manager/manager_settings/settings_help_support/schemas/ManagerSettingsHelpSupportApiSchema';
import type {
  ManagerSettingsHelpSupportAnnouncement,
  ManagerSettingsHelpSupportTicket,
} from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';
import { getAuthToken, getRefreshToken, isJwtExpiringSoon, refreshAuthSession } from '@/lib/auth';
import { frontendRuntimeConfig } from '@/lib/env';
import { StatusCodes } from 'http-status-codes';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from server.',
    requestId,
    statusCode: StatusCodes.BAD_GATEWAY,
    errorCode: 'INVALID_RESPONSE_SCHEMA',
  };
}

export async function fetchManagerHelpSupportTickets(
  params?: { page?: number; limit?: number },
): Promise<ApiResponse<ManagerSettingsHelpSupportTicket[]>> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  const res = await apiFetch<unknown>(`${MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS}${suffix}`, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerSettingsHelpSupportTicketsListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerSettingsHelpSupportTicket[]>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function fetchManagerHelpSupportAnnouncements(
  params?: { page?: number; limit?: number },
): Promise<ApiResponse<ManagerSettingsHelpSupportAnnouncement[]>> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  const res = await apiFetch<unknown>(`${MANAGER_SETTINGS_HELP_SUPPORT_API.ANNOUNCEMENTS}${suffix}`, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerSettingsHelpSupportAnnouncementsListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerSettingsHelpSupportAnnouncement[]>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function fetchManagerHelpSupportSystemStatus() {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.SYSTEM_STATUS, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerSettingsHelpSupportSystemStatusSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<{ databaseConnected: boolean; serverTimeUtc: string; services: Array<{ name: string; status: string }> }>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function createManagerHelpSupportTicket(
  body: { branchId?: string; category: string; subject: string; description: string; priority: string },
  idempotencyKey: string,
): Promise<ApiResponse<Record<string, unknown>>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.CREATE_TICKET, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsHelpSupportTicketCreateResponseSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse<Record<string, unknown>>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function replyManagerHelpSupportTicket(
  ticketId: string,
  message: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerSettingsHelpSupportTicket>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.REPLY_TICKET(ticketId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({ message }),
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsHelpSupportTicketDetailSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerSettingsHelpSupportTicket>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function updateManagerHelpSupportTicketStatus(
  ticketId: string,
  status: 'OPEN' | 'CLOSED',
  idempotencyKey: string,
): Promise<ApiResponse<ManagerSettingsHelpSupportTicket>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.UPDATE_STATUS(ticketId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status }),
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsHelpSupportTicketDetailSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerSettingsHelpSupportTicket>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function uploadManagerHelpSupportAttachment(
  ticketId: string,
  file: File,
  idempotencyKey: string,
): Promise<ApiResponse<Record<string, unknown>>> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.UPLOAD_ATTACHMENT(ticketId), {
    method: 'POST',
    idempotencyKey,
    body: formData,
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsHelpSupportTicketCreateResponseSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse<Record<string, unknown>>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function downloadManagerHelpSupportAttachment(ticketId: string): Promise<Response> {
  const path = MANAGER_SETTINGS_HELP_SUPPORT_API.DOWNLOAD_ATTACHMENT(ticketId);
  const baseUrl = frontendRuntimeConfig?.NEXT_PUBLIC_API_BASE_URL
    ? frontendRuntimeConfig.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, '')
    : '';
  const finalUrl = path.startsWith('http') || !baseUrl ? path : `${baseUrl}${path}`;
  const headers = new Headers();
  if (typeof window !== 'undefined') {
    let token = getAuthToken('manager');
    const hasRefresh = Boolean(getRefreshToken('manager'));
    if (hasRefresh && (!token || isJwtExpiringSoon(token, 60))) {
      const refreshed = await refreshAuthSession('manager', false);
      if (refreshed) token = refreshed;
    }
    if (token && token.trim().length > 0) {
      headers.set('Authorization', `Bearer ${token.trim()}`);
    }
  }
  let response = await fetch(finalUrl, {
    method: 'GET',
    credentials: 'include',
    headers,
  });
  if (response.status === StatusCodes.UNAUTHORIZED && typeof window !== 'undefined' && getRefreshToken('manager')) {
    const nextToken = await refreshAuthSession('manager', true);
    if (nextToken) {
      headers.set('Authorization', `Bearer ${nextToken.trim()}`);
      response = await fetch(finalUrl, {
        method: 'GET',
        credentials: 'include',
        headers,
      });
    }
  }
  return response;
}
