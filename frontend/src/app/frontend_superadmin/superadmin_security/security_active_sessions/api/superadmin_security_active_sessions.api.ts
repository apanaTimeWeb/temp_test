// RESPONSIBILITY: Define the typed API/query boundary for security active sessions.
// FLOW: Feature caller -> superadmin_security/security_active_sessions/api/superadmin_security_active_sessions.api.ts -> apiFetch -> Zod validation -> typed caller.
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import {
  extractActiveSessionsArray,
  extractActiveSessionsObject,
} from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/utils/SuperadminSecurityActiveSessionsEnvelope';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/config/superadmin_security_active_sessions.url_config';
import {
  ActiveSessionRecordSchema,
  ActiveSessionsListPayloadSchema,
  ActiveSessionsRevokeAllPayloadSchema,
  type ActiveSessionRecordDto,
  type ActiveSessionsListPayloadDto,
  type ActiveSessionsRevokeAllPayloadDto,
} from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/schemas/SuperadminSecurityActiveSessionsPolicySchema';

export const SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API,
} as const;

export interface FetchActiveSessionsQuery {
  page?: number;
  limit?: number;
  scope?: 'all' | 'superadmin' | 'library_admin';
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

function assertApiOk(res: unknown, fallbackMessage: string): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success: unknown }).success === false) {
    throw new Error(fallbackMessage);
  }
}

export async function fetchActiveSessions(
  query: FetchActiveSessionsQuery = {},
): Promise<ActiveSessionsListPayloadDto> {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set('page', String(query.page));
  if (query.limit !== undefined) params.set('limit', String(query.limit));
  if (query.scope) params.set('scope', query.scope);
  if (query.search && query.search.trim().length > 0) params.set('search', query.search.trim());
  if (query.dateFrom && query.dateFrom.trim().length > 0) params.set('dateFrom', query.dateFrom.trim());
  if (query.dateTo && query.dateTo.trim().length > 0) params.set('dateTo', query.dateTo.trim());
  const qs = params.toString();
  const url = qs
    ? `${SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.LIST}?${qs}`
    : SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.LIST;

  const res = await apiFetch<unknown>(url);
  assertApiOk(res, 'Failed to load active sessions');

  const obj = extractActiveSessionsObject(res);
  if (obj && Array.isArray(obj.items)) {
    const parsed = ActiveSessionsListPayloadSchema.safeParse(obj);
    if (!parsed.success) {
      throw new Error('Invalid active sessions response payload');
    }
    return parsed.data;
  }

  const items = extractActiveSessionsArray(res);
  if (!items) {
    throw new Error('Unexpected active sessions response shape');
  }
  const parsed = ActiveSessionsListPayloadSchema.safeParse({ total: items.length, items });
  if (!parsed.success) {
    throw new Error('Invalid active sessions list items');
  }
  return parsed.data;
}

export async function revokeActiveSession(
  sessionId: string,
  idempotencyKey?: string,
): Promise<ActiveSessionRecordDto> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.REVOKE(sessionId), {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  assertApiOk(res, `Failed to revoke active session ${sessionId}`);

  const obj = extractActiveSessionsObject(res);
  const parsed = ActiveSessionRecordSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid revoke session response payload');
  }
  return parsed.data;
}

export async function revokeAllActiveSessions(
  idempotencyKey?: string,
): Promise<ActiveSessionsRevokeAllPayloadDto> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.REVOKE_ALL, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  assertApiOk(res, 'Failed to terminate active sessions');

  const obj = extractActiveSessionsObject(res);
  const parsed = ActiveSessionsRevokeAllPayloadSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid revoke-all sessions response payload');
  }
  return parsed.data;
}
