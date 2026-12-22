// RESPONSIBILITY: Leaf-local session scope reader for tenant-safe TanStack Query keys.
import { getCurrentUser } from '@/lib/auth';
import type { SystemHealthQueryScope } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.query_keys';

export function readSystemHealthScope(): SystemHealthQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}
