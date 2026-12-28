// RESPONSIBILITY: Resolve session-safe TanStack Query cache scope for data_restore_operations (Rule 18).
// FLOW: useSuperadminDataRestoreOperations -> readRestoreOperationsCacheScope -> query key tuple

import { getCurrentUser } from '@/lib/auth';

const DEFAULT_SCOPE = 'session:default';

export function readRestoreOperationsCacheScope(): string {
  if (typeof window === 'undefined') return DEFAULT_SCOPE;
  try {
    const user = getCurrentUser('superadmin');
    const id = user?.id?.trim() || user?.email?.trim();
    return id && id.length > 0 ? `superadmin:${id}` : DEFAULT_SCOPE;
  } catch {
    return DEFAULT_SCOPE;
  }
}
