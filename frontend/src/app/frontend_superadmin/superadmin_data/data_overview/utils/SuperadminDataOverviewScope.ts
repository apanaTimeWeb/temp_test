// RESPONSIBILITY: Resolve session-safe TanStack Query cache scope for data_overview (Rule 18).
// FLOW: useSuperadminDataOverview -> readDataOverviewCacheScope -> query key tuple

import { getCurrentUser } from '@/lib/auth';

const DEFAULT_SCOPE = 'session:default';

export function readDataOverviewCacheScope(): string {
  if (typeof window === 'undefined') return DEFAULT_SCOPE;
  try {
    const user = getCurrentUser('superadmin');
    const id = user?.id?.trim() || user?.email?.trim();
    return id && id.length > 0 ? `superadmin:${id}` : DEFAULT_SCOPE;
  } catch {
    return DEFAULT_SCOPE;
  }
}
