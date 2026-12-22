// RESPONSIBILITY: Derive tenant/actor cache scope key for superadmin_navigation/navigation_shell query isolation.
// FLOW: useSuperadminNavigationShellContext -> readNavigationShellCacheScope -> TanStack Query scoped key

import { getCurrentUser } from '@/lib/auth';

export function readNavigationShellCacheScope(): string {
  if (typeof window === 'undefined') return 'superadmin:ssr';
  try {
    const user = getCurrentUser('superadmin') as { id?: unknown; tenantId?: unknown; role?: unknown } | null;
    if (user) {
      const role = typeof user.role === 'string' && user.role.trim() ? user.role.trim() : 'superadmin';
      const tenant = typeof user.tenantId === 'string' && user.tenantId.trim() ? user.tenantId.trim() : 'global';
      const actor = typeof user.id === 'string' && user.id.trim() ? user.id.trim() : 'anon';
      return `${role}:${tenant}:${actor}`;
    }
  } catch {
    // Ignore storage read errors and fall back to default scope.
  }
  return 'superadmin:global:anon';
}
