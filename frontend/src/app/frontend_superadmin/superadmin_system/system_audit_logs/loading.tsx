'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_system/system_audit_logs; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> loading UI -> route content when ready.
/** Framework loading boundary delegates to the feature-local skeleton component. */
import SuperadminAuditLogsListSkeleton from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsListSkeleton';

export default function ModuleLoading() {
  return <SuperadminAuditLogsListSkeleton />;
}
