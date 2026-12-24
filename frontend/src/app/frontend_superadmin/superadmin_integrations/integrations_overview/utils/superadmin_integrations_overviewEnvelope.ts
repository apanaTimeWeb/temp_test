// utils/superadmin_integrations_overviewEnvelope.ts
// RESPONSIBILITY: Leaf-local envelope array extractor & session scope reader (Strict WET isolation).
import { getCurrentUser } from '@/lib/auth';
import type { IntegrationsQueryScope } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.query_keys';

export function readIntegrationsScope(): IntegrationsQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function extractIntegrationsArray<T = unknown>(payload: unknown): T[] | null {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Record<string, unknown>;
  if (Array.isArray(root.data)) return root.data as T[];
  if (Array.isArray(root.items)) return root.items as T[];
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    const inner = root.data as Record<string, unknown>;
    if (Array.isArray(inner.data)) return inner.data as T[];
    if (Array.isArray(inner.items)) return inner.items as T[];
  }
  return null;
}

export function unwrapIntegrationsRecord(res: unknown): Record<string, unknown> | undefined {
  if (!res || typeof res !== 'object') return undefined;
  const val = 'data' in res ? (res as { data?: unknown }).data : res;
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as Record<string, unknown>) : undefined;
}

export function buildIntegrationsInvalidResponse(
  requestId: string | undefined,
  message: string,
  statusCode: number,
): {
  success: false;
  message: string;
  data: null;
  error: string;
  errorCode: string;
  statusCode: number;
  requestId: string;
} {
  return {
    success: false,
    message,
    data: null,
    error: 'INVALID_RESPONSE',
    errorCode: 'INTEGRATIONS.INVALID_RESPONSE',
    statusCode,
    requestId: requestId ?? '',
  };
}
