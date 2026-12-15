// RESPONSIBILITY: Define the typed API/query boundary for support tickets.
// FLOW: Feature caller -> superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SUPPORT_TICKETS_API } from '@/app/frontend_superadmin/superadmin_support/support_tickets/config/superadmin_support_tickets.url_config';

export const SUPERADMINSUPPORTTICKETSOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SUPPORT_TICKETS_API,
} as const;

export async function fetchSupportTickets(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SUPPORT_TICKETS_API.LIST);
}

export async function createSupportTicket(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SUPPORT_TICKETS_API.CREATE, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function transitionSupportTicket(
  ticketId: string,
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SUPPORT_TICKETS_API.TRANSITION(ticketId), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}
