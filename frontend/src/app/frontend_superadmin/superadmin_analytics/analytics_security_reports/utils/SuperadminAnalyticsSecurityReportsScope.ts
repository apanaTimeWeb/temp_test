// RESPONSIBILITY: Derive tenant/user cache scope key for analytics_security_reports query isolation without reading tokens.
// FLOW: useSuperadminAnalyticsSecurityReports -> readSecurityReportsCacheScope -> TanStack Query scoped key

export function readSecurityReportsCacheScope(): string {
  if (typeof window === 'undefined') return 'superadmin:ssr';
  try {
    const raw = window.localStorage.getItem('user') ?? window.sessionStorage.getItem('user');
    if (raw) {
      const parsed = JSON.parse(raw) as { id?: unknown; tenantId?: unknown; role?: unknown };
      const role = typeof parsed.role === 'string' && parsed.role.trim() ? parsed.role.trim() : 'superadmin';
      const tenant = typeof parsed.tenantId === 'string' && parsed.tenantId.trim() ? parsed.tenantId.trim() : 'global';
      const actor = typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id.trim() : 'anon';
      return `${role}:${tenant}:${actor}`;
    }
  } catch {
    // Ignore storage read or JSON parse failures and fall back to default scope.
  }
  return 'superadmin:global:anon';
}
