// RESPONSIBILITY: Resolve session-safe TanStack Query cache scope for data_restore_operations (Rule 18).
// FLOW: useSuperadminDataRestoreOperations -> readRestoreOperationsCacheScope -> query key tuple

const DEFAULT_SCOPE = 'session:default';

export function readRestoreOperationsCacheScope(): string {
  if (typeof window === 'undefined') return DEFAULT_SCOPE;
  try {
    const raw =
      window.localStorage.getItem('user_scope') ??
      window.localStorage.getItem('active_tenant_id') ??
      window.sessionStorage.getItem('user_scope');
    const normalized = raw?.trim();
    return normalized && normalized.length > 0 ? normalized : DEFAULT_SCOPE;
  } catch {
    return DEFAULT_SCOPE;
  }
}
