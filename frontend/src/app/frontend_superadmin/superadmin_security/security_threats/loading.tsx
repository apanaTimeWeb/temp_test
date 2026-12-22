'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_security/security_threats; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminSecurityThreatsListSkeleton -> route content when ready.
import SuperadminSecurityThreatsListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_threats/components/SuperadminSecurityThreatsListSkeleton';

export default function ModuleLoading() {
  return <SuperadminSecurityThreatsListSkeleton />;
}
