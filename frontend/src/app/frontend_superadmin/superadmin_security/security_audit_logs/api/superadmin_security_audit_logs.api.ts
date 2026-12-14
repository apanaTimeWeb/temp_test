// RESPONSIBILITY: Typed API boundary for security_audit_logs wired strictly to /api/v1/superadmin/security/audit-logs.
// FLOW: hooks -> superadmin_security_audit_logs.api.ts -> apiFetch -> SuperadminSecurityAuditLogsController

import { apiFetch } from '@/lib/api';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_API } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/config/superadmin_security_audit_logs.url_config';
import type {
  SecurityAuditLogRecord,
  SecurityAuditLogsFilterParams,
  SecurityAuditLogsPageData,
} from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/types/superadmin_security_audit_logs.types';

function normalizeItem(raw: unknown): SecurityAuditLogRecord {
  const row = (raw ?? {}) as Record<string, unknown>;
  return {
    id: String(row.id ?? ''),
    actorId: String(row.actorId ?? row.actor_id ?? '—'),
    operation: String(row.operation ?? '—'),
    resourceType: String(row.resourceType ?? row.resource_type ?? '—'),
    resourceId: String(row.resourceId ?? row.resource_id ?? '—'),
    occurredAt: String(row.occurredAt ?? row.occurred_at ?? ''),
  };
}

export async function fetchSecurityAuditLogs(
  params: SecurityAuditLogsFilterParams,
): Promise<SecurityAuditLogsPageData> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.operation?.trim()) qs.set('operation', params.operation.trim());
  if (params.actorId?.trim()) qs.set('actorId', params.actorId.trim());

  const queryStr = qs.toString();
  const url = queryStr
    ? `${SUPERADMIN_SECURITY_AUDIT_LOGS_API.LIST}?${queryStr}`
    : SUPERADMIN_SECURITY_AUDIT_LOGS_API.LIST;

  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load security audit logs');
  }

  const envelope = res as unknown as { data?: unknown; total?: unknown; items?: unknown };
  const inner =
    envelope.data && typeof envelope.data === 'object' && !Array.isArray(envelope.data)
      ? (envelope.data as { total?: unknown; items?: unknown })
      : envelope;

  const rawItems = Array.isArray(inner.items)
    ? inner.items
    : Array.isArray(envelope.data)
      ? envelope.data
      : [];

  return {
    total: Number(inner.total ?? rawItems.length),
    items: rawItems.map(normalizeItem),
  };
}
