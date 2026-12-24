// RESPONSIBILITY: Resolve session-safe TanStack Query cache scope for analytics_platform_reports (Rule 18).
// FLOW: useSuperadminAnalyticsPlatformReports -> readPlatformReportsCacheScope -> query key tuple

const DEFAULT_SCOPE = 'superadmin:analytics_platform_reports:anonymous';

interface SessionScopeRecord {
  readonly role?: unknown;
  readonly userId?: unknown;
  readonly tenantId?: unknown;
  readonly libraryId?: unknown;
  readonly branchId?: unknown;
  readonly sessionId?: unknown;
}

function asNonEmpty(value: unknown): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : 'all';
}

export function readPlatformReportsCacheScope(): string {
  if (typeof window === 'undefined') return DEFAULT_SCOPE;
  try {
    const rawUser = window.localStorage.getItem('user_superadmin');
    if (rawUser) {
      const parsed = JSON.parse(rawUser) as SessionScopeRecord;
      const role = asNonEmpty(parsed.role);
      const userId = asNonEmpty(parsed.userId);
      const tenant = asNonEmpty(parsed.tenantId ?? parsed.libraryId);
      const branch = asNonEmpty(parsed.branchId);
      const session = asNonEmpty(parsed.sessionId);
      return `${role}:analytics_platform_reports:${tenant}:${branch}:${userId}:${session}`;
    }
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
