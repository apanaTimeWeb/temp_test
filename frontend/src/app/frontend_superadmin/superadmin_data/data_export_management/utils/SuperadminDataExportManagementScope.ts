// RESPONSIBILITY: Resolve session-safe TanStack Query cache scope for data_export_management (Rule 18).
// FLOW: useSuperadminDataExportManagement -> readExportManagementCacheScope -> query key tuple

import { getCurrentUser } from '@/lib/auth';

const DEFAULT_SCOPE = 'session:default';

export function readExportManagementCacheScope(): string {
  if (typeof window === 'undefined') return DEFAULT_SCOPE;
  try {
    const user = getCurrentUser('superadmin');
    const id = user?.id?.trim() || user?.email?.trim();
    return id && id.length > 0 ? `superadmin:${id}` : DEFAULT_SCOPE;
  } catch {
    return DEFAULT_SCOPE;
  }
}
