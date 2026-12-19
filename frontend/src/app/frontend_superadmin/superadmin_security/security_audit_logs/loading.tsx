'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_security/security_audit_logs; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> loading UI -> route content when ready.
import SuperadminSecurityAuditLogsListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/components/SuperadminSecurityAuditLogsListSkeleton';

export default function ModuleLoading() {
  return <SuperadminSecurityAuditLogsListSkeleton />;
}
