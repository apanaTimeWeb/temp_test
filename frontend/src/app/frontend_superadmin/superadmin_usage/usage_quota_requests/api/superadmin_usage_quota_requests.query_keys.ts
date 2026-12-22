// api/superadmin_usage_quota_requests.query_keys.ts
export interface QuotaRequestsQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'usage', 'quota-requests'] as const;
const scopeParts = (s: QuotaRequestsQueryScope) => [s.tenantId ?? 'platform', s.branchId ?? 'all', s.userId ?? 'anon'] as const;

export const SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS = {
  all: BASE,
  list: (filters: { search?: string; status?: string; resourceType?: string }) => [...BASE, 'list', filters] as const,
  kpis: () => [...BASE, 'kpis'] as const,
  scopedAll: (s: QuotaRequestsQueryScope) => [...BASE, ...scopeParts(s)] as const,
  scopedList: (s: QuotaRequestsQueryScope, filters: { search?: string; status?: string; resourceType?: string; page?: number; limit?: number }) =>
    [...BASE, ...scopeParts(s), 'list', filters] as const,
  scopedKpis: (s: QuotaRequestsQueryScope) => [...BASE, ...scopeParts(s), 'kpis'] as const,
} as const;
