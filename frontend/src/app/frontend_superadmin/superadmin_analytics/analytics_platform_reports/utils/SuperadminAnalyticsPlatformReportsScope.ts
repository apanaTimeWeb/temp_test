// RESPONSIBILITY: Resolve session-safe TanStack Query cache scope for analytics_platform_reports (Rule 18).
// FLOW: useSuperadminAnalyticsPlatformReports -> readPlatformReportsCacheScope -> query key tuple

import { getCurrentUser } from '@/lib/auth';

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
    const user = getCurrentUser('superadmin');
    const id = user?.id?.trim() || user?.email?.trim();
    return id && id.length > 0 ? `superadmin:${id}` : DEFAULT_SCOPE;
  } catch {
    return DEFAULT_SCOPE;
  }
}
