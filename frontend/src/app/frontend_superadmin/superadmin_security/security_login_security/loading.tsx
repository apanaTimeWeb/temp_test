'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_security/security_login_security; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> loading UI -> route content when ready.
/** Framework loading boundary delegates to the feature-local skeleton component. */
import SuperadminSecurityLoginSecurityListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_login_security/components/SuperadminSecurityLoginSecurityListSkeleton';

export default function ModuleLoading() {
  return <SuperadminSecurityLoginSecurityListSkeleton />;
}
