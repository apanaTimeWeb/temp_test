import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerHelpSupportTickets() {
  return apiFetch<unknown>('/api/v1/manager/settings/help-support/tickets', { method: 'GET' });
}

export async function fetchManagerHelpSupportAnnouncements() {
  return apiFetch<unknown>('/api/v1/manager/settings/help-support/announcements', { method: 'GET' });
}

export async function createManagerHelpSupportTicket(body: {
  branchId: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
}) {
  return apiFetch<Record<string, unknown>>('/api/v1/manager/settings/help-support/tickets', {
    method: 'POST',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(body),
  });
}
