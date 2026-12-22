import { MANAGER_SETTINGS_HELP_SUPPORT_API } from '@/app/frontend_manager/manager_settings/settings_help_support/config/manager_settings_help_support.url_config';
import {
  ManagerSettingsHelpSupportAnnouncementsListSchema,
  ManagerSettingsHelpSupportSystemStatusSchema,
  ManagerSettingsHelpSupportTicketCreateResponseSchema,
  ManagerSettingsHelpSupportTicketsListSchema,
} from '@/app/frontend_manager/manager_settings/settings_help_support/schemas/ManagerSettingsHelpSupportApiSchema';
import type {
  ManagerSettingsHelpSupportAnnouncement,
  ManagerSettingsHelpSupportTicket,
} from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from server.',
    requestId,
    statusCode: HTTP_BAD_GATEWAY,
    errorCode: 'INVALID_RESPONSE_SCHEMA',
  };
}

export async function fetchManagerHelpSupportTickets(): Promise<
  ApiResponse<ManagerSettingsHelpSupportTicket[]>
> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS, {
    method: 'GET',
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsHelpSupportTicketsListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerSettingsHelpSupportTicket[]>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function fetchManagerHelpSupportAnnouncements(): Promise<
  ApiResponse<ManagerSettingsHelpSupportAnnouncement[]>
> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.ANNOUNCEMENTS, {
    method: 'GET',
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsHelpSupportAnnouncementsListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerSettingsHelpSupportAnnouncement[]>(res.requestId);
  }

  return { ...res, data: parsed.data };
}

export async function fetchManagerHelpSupportSystemStatus() {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.SYSTEM_STATUS, {
    method: 'GET',
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsHelpSupportSystemStatusSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<{
      databaseConnected: boolean;
      serverTimeUtc: string;
      services: Array<{ name: string; status: string }>;
    }>(res.requestId);
  }

  return { ...res, data: parsed.data };
}

export async function createManagerHelpSupportTicket(
  body: {
    branchId?: string;
    category: string;
    subject: string;
    description: string;
    priority: string;
  },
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
