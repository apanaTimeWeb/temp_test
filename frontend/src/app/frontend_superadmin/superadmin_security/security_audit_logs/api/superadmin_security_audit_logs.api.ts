// RESPONSIBILITY: Typed API boundary for security_audit_logs wired strictly to /api/v1/superadmin/security/audit-logs.
// FLOW: hooks -> superadmin_security_audit_logs.api.ts -> apiFetch -> Zod validation -> SuperadminSecurityAuditLogsController

import { apiFetch } from '@/lib/api';
import {
  extractSecurityAuditLogsArray,
  extractSecurityAuditLogsObject,
} from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/utils/SuperadminSecurityAuditLogsEnvelope';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_API } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/config/superadmin_security_audit_logs.url_config';
import { SecurityAuditLogsResponseSchema } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/schemas/SuperadminSecurityAuditLogsSchema';
import type {
  SecurityAuditLogsFilterParams,
  SecurityAuditLogsPageData,
} from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/types/superadmin_security_audit_logs.types';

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
  if (res && typeof res === 'object' && 'success' in res && !res.success) {
    throw new Error(res.message || 'Failed to load security audit logs');
  }

  const obj = extractSecurityAuditLogsObject(res);
  if (obj && Array.isArray(obj.items)) {
    const parsed = SecurityAuditLogsResponseSchema.safeParse(obj);
    if (!parsed.success) {
      throw new Error('Invalid security audit logs response payload');
    }
    return {
      total: parsed.data.meta?.total ?? parsed.data.total ?? parsed.data.items.length,
      items: parsed.data.items,
      ...(parsed.data.meta ? { meta: parsed.data.meta } : {}),
    };
  }

  const rawItems = extractSecurityAuditLogsArray(res);
  if (!rawItems) {
    throw new Error('Unexpected security audit logs response shape');
  }
  const parsed = SecurityAuditLogsResponseSchema.safeParse({
    total: rawItems.length,
    items: rawItems,
  });
  if (!parsed.success) {
    throw new Error('Invalid security audit logs items');
  }
  return {
    total: parsed.data.total ?? parsed.data.items.length,
    items: parsed.data.items,
  };
}
