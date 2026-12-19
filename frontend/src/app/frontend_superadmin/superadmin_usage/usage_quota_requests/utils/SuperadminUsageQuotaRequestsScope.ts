// utils/SuperadminUsageQuotaRequestsScope.ts
// RESPONSIBILITY: Leaf-local session scope reader for tenant-safe TanStack Query keys.
import { getCurrentUser } from '@/lib/auth';
import type { QuotaRequestsQueryScope } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.query_keys';

export function readQuotaRequestsScope(): QuotaRequestsQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}
