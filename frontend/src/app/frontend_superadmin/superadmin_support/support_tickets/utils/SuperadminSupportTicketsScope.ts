// RESPONSIBILITY: Leaf-local session scope reader for tenant-safe TanStack Query keys.
import { getCurrentUser } from '@/lib/auth';
import type { SupportTicketsQueryScope } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets.query_keys';

export function readSupportTicketsScope(): SupportTicketsQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}
