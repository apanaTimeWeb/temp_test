import { MANAGER_SETTINGS_HELP_SUPPORT_API } from '@/app/frontend_manager/manager_settings/settings_help_support/config/manager_settings_help_support.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerHelpSupportTickets() {
  return apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS, { method: 'GET' });
}

export async function fetchManagerHelpSupportAnnouncements() {
  return apiFetch<unknown>(MANAGER_SETTINGS_HELP_SUPPORT_API.ANNOUNCEMENTS, { method: 'GET' });
}

export async function createManagerHelpSupportTicket(
  body: {
    branchId: string;
    category: string;
    subject: string;
    description: string;
    priority: string;
  },
  idempotencyKey?: string,
) {
  return apiFetch<Record<string, unknown>>(MANAGER_SETTINGS_HELP_SUPPORT_API.CREATE_TICKET, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
