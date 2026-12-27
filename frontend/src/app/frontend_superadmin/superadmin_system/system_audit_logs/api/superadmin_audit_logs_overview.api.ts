// RESPONSIBILITY: Define the typed API/query boundary for system audit logs with Zod validation.
// FLOW: useSuperadminSystemAuditLogs -> superadmin_audit_logs_overview.api.ts -> apiFetch -> backend controller.

import { apiFetch } from '@/lib/api';
import { SUPERADMIN_SYSTEM_AUDIT_LOGS_API } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/config/superadmin_audit_logs.url_config';
import {
  SystemAuditLogsListResponseSchema,
  type SystemAuditLogsListContract,
} from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/schemas/SuperadminAuditLogsSchema';

export const SUPERADMINAUDITLOGSOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SYSTEM_AUDIT_LOGS_API,
} as const;

export interface FetchSystemAuditLogsParams {
  action?: string;
  actorId?: string;
  libraryId?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

function unwrapEnvelope(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const obj = raw as Record<string, unknown>;
  if ('success' in obj && obj.success === false) {
    throw new Error('Failed to load system audit logs');
  }
  if ('data' in obj && obj.data && typeof obj.data === 'object') {
    return obj.data;
  }
  return raw;
}

export async function fetchSystemAuditLogs(
  params?: FetchSystemAuditLogsParams,
): Promise<SystemAuditLogsListContract> {
  const qs = new URLSearchParams();
  if (params?.action && params.action !== 'All Actions') qs.set('action', params.action);
  if (params?.actorId?.trim()) qs.set('actorId', params.actorId.trim());
  if (params?.libraryId?.trim()) qs.set('libraryId', params.libraryId.trim());
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  if (params?.dateFrom?.trim()) qs.set('dateFrom', params.dateFrom.trim());
  if (params?.dateTo?.trim()) qs.set('dateTo', params.dateTo.trim());
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));

  const queryString = qs.toString();
  const url = queryString
    ? `${SUPERADMIN_SYSTEM_AUDIT_LOGS_API.LIST}?${queryString}`
    : SUPERADMIN_SYSTEM_AUDIT_LOGS_API.LIST;

  const res = await apiFetch<unknown>(url);
  const parsed = SystemAuditLogsListResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid audit logs response');
  }
  return parsed.data;
}
