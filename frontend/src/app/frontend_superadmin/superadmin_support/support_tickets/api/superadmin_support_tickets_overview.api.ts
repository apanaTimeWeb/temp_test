// RESPONSIBILITY: Typed API client for support_tickets with Zod response and payload validation.
// FLOW: useSuperadminSupportTicketsOverview -> superadmin_support_tickets_overview.api.ts -> SUPERADMIN_SUPPORT_TICKETS_API

import { apiFetch, apiFetchBlob } from '@/lib/api';
import { SUPERADMIN_SUPPORT_TICKETS_API } from '@/app/frontend_superadmin/superadmin_support/support_tickets/config/superadmin_support_tickets.url_config';
import {
  SupportTicketAccessLeaseResponseSchema,
  SupportTicketAgentsResponseSchema,
  SupportTicketCreatePayloadSchema,
  SupportTicketGrantLeasePayloadSchema,
  SupportTicketLibrariesResponseSchema,
  SupportTicketMutationResponseSchema,
  SupportTicketRevokeLeaseResponseSchema,
  SupportTicketsListResponseSchema,
  SupportTicketTransitionPayloadSchema,
  type SupportTicketAgentOptionContract,
  type SupportTicketLibraryOptionContract,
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
    throw new Error('Support tickets request failed');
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

const MAX_EXPORT_PAGES = 50;
const EXPORT_PAGE_SIZE = 100;

export async function fetchAllSupportTickets(
  params?: Omit<FetchSupportTicketsParams, 'page' | 'limit'>,
): Promise<{ items: Array<Record<string, unknown>>; total: number; truncated: boolean }> {
  const collected: Array<Record<string, unknown>> = [];
  let total = 0;
  let page = 1;
  while (page <= MAX_EXPORT_PAGES) {
    const res = await fetchSupportTickets({ ...params, page, limit: EXPORT_PAGE_SIZE });
    total = res.total ?? res.summary?.total ?? collected.length + res.items.length;
    collected.push(...res.items);
    if (res.items.length < EXPORT_PAGE_SIZE || collected.length >= total) {
      return { items: collected, total, truncated: false };
    }
    page += 1;
  }
  return { items: collected, total, truncated: collected.length < total };
}

export async function fetchSupportTicketLibraries(
  search?: string,
): Promise<SupportTicketLibraryOptionContract[]> {
  const qs = new URLSearchParams();
  if (search?.trim()) qs.set('search', search.trim());
  const url = qs.toString()
    ? `${SUPERADMIN_SUPPORT_TICKETS_API.LIBRARIES}?${qs.toString()}`
    : SUPERADMIN_SUPPORT_TICKETS_API.LIBRARIES;
  const res = await apiFetch<unknown>(url);
  const parsed = SupportTicketLibrariesResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid support ticket libraries response');
  }
  return parsed.data.items;
}

export async function fetchSupportTicketAgents(): Promise<SupportTicketAgentOptionContract[]> {
  const res = await apiFetch<unknown>(SUPERADMIN_SUPPORT_TICKETS_API.AGENTS);
  const parsed = SupportTicketAgentsResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid support ticket agents response');
  }
  return parsed.data.items;
}

export async function fetchSupportTicketAttachmentBlob(ticketId: string): Promise<Blob | null> {
  return apiFetchBlob(SUPERADMIN_SUPPORT_TICKETS_API.ATTACHMENT(ticketId));
}

export async function grantSupportTicketAccessLease(
  ticketId: string,
  payload: {
    granteeUserId: string;
    durationMinutes: number;
    scope: 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation';
    justification: string;
  },
  idempotencyKey: string,
) {
  const validated = SupportTicketGrantLeasePayloadSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_SUPPORT_TICKETS_API.ACCESS_LEASE(ticketId), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(validated),
  });
  const parsed = SupportTicketAccessLeaseResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success || !parsed.data.lease) {
    throw new Error(parsed.success ? 'Missing persisted lease' : (parsed.error.issues[0]?.message ?? 'Invalid lease response'));
  }
  return parsed.data.lease;
}

export async function revokeSupportTicketAccessLease(ticketId: string, idempotencyKey?: string) {
  const res = await apiFetch<unknown>(SUPERADMIN_SUPPORT_TICKETS_API.ACCESS_LEASE(ticketId), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? crypto.randomUUID(),
  });
  const parsed = SupportTicketRevokeLeaseResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid revoke lease response');
  }
  return parsed.data;
}
