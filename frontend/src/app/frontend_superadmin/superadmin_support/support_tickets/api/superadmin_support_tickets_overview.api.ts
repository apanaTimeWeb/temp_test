// RESPONSIBILITY: Typed API client for support_tickets with Zod response and payload validation.
// FLOW: useSuperadminSupportTicketsOverview -> superadmin_support_tickets_overview.api.ts -> SUPERADMIN_SUPPORT_TICKETS_API

import { apiFetch } from '@/lib/api';
import { SUPERADMIN_SUPPORT_TICKETS_API } from '@/app/frontend_superadmin/superadmin_support/support_tickets/config/superadmin_support_tickets.url_config';
import {
  SupportTicketCreatePayloadSchema,
  SupportTicketMutationResponseSchema,
  SupportTicketsListResponseSchema,
  SupportTicketTransitionPayloadSchema,
  type SupportTicketMutationContract,
  type SupportTicketsListContract,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/schemas/SuperadminSupportTicketsSchema';

export const SUPERADMINSUPPORTTICKETSOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SUPPORT_TICKETS_API,
} as const;

export interface FetchSupportTicketsParams {
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

function unwrapEnvelope(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const obj = raw as Record<string, unknown>;
  if ('success' in obj && obj.success === false) {
    const message = typeof obj.message === 'string' && obj.message.trim()
      ? obj.message
      : 'Support tickets request failed';
    throw new Error(message);
  }
  if ('data' in obj && obj.data && typeof obj.data === 'object') {
    return obj.data;
  }
  return raw;
}

export async function fetchSupportTickets(
  params?: FetchSupportTicketsParams,
): Promise<SupportTicketsListContract> {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'All') qs.set('status', params.status);
  if (params?.priority && params.priority !== 'all') qs.set('priority', params.priority);
  if (params?.category && params.category !== 'all') qs.set('category', params.category);
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));

  const queryString = qs.toString();
  const url = queryString
    ? `${SUPERADMIN_SUPPORT_TICKETS_API.LIST}?${queryString}`
    : SUPERADMIN_SUPPORT_TICKETS_API.LIST;

  const res = await apiFetch<unknown>(url);
  const parsed = SupportTicketsListResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid support tickets list response');
  }
  return parsed.data;
}

export async function createSupportTicket(
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<SupportTicketMutationContract> {
  const validatedPayload = SupportTicketCreatePayloadSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_SUPPORT_TICKETS_API.CREATE, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(validatedPayload),
  });
  const parsed = SupportTicketMutationResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid create ticket response');
  }
  return parsed.data;
}

export async function transitionSupportTicket(
  ticketId: string,
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<SupportTicketMutationContract> {
  const validatedPayload = SupportTicketTransitionPayloadSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_SUPPORT_TICKETS_API.TRANSITION(ticketId), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(validatedPayload),
  });
  const parsed = SupportTicketMutationResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid transition ticket response');
  }
  return parsed.data;
}
