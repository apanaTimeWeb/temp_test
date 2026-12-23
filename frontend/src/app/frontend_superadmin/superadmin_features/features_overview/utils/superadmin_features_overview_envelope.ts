// RESPONSIBILITY: Leaf-local API envelope extractors and session scope helper (Strict WET isolation).
import { getCurrentUser } from '@/lib/auth';
import type { FeaturesOverviewQueryScope } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.query_keys';

export function readFeaturesQueryScope(): FeaturesOverviewQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function extractFeaturesArray<T = unknown>(payload: unknown): T[] | null {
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

export function unwrapFeaturesObject(res: unknown): unknown {
  if (res && typeof res === 'object' && 'data' in res) {
    const inner = (res as { data?: unknown }).data;
    if (inner !== undefined && inner !== null) return inner;
  }
  return res;
}

export function readFeaturesFailureMessage(res: unknown, defaultMsg: string): string | null {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    const rec = res as { code?: unknown; errorCode?: unknown; statusCode?: unknown };
    const code = typeof rec.code === 'string' ? rec.code.toUpperCase() : '';
    const errCode = typeof rec.errorCode === 'string' && /^[A-Z0-9._-]{3,64}$/.test(rec.errorCode) ? rec.errorCode : '';
    const statusCode = typeof rec.statusCode === 'number' && Number.isInteger(rec.statusCode) ? rec.statusCode : undefined;
    const suffix = `${statusCode ? ` (HTTP ${statusCode})` : ''}${errCode ? ` [${errCode}]` : ''}`;
    if (code === 'UNAUTHORIZED' || code === 'UNAUTHENTICATED' || statusCode === 401) return `Authentication required.${suffix}`;
    if (code === 'FORBIDDEN' || statusCode === 403) return `You do not have permission to perform this action.${suffix}`;
    if (code === 'NOT_FOUND' || statusCode === 404) return `Requested resource was not found.${suffix}`;
    if (code === 'CONFLICT' || statusCode === 409) return `Request conflicts with current state. Please refresh and retry.${suffix}`;
    if (code === 'VALIDATION_ERROR' || code === 'BAD_REQUEST' || statusCode === 400) return `Invalid request parameters.${suffix}`;
    return `${defaultMsg}${suffix}`;
  }
  return null;
}
