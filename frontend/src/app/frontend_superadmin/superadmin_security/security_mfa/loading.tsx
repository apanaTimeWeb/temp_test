'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_security/security_mfa; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> loading UI -> route content when ready.
/** Framework loading boundary delegates to the feature-local skeleton component. */
import SuperadminSecurityMfaListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_mfa/components/SuperadminSecurityMfaListSkeleton';

export default function ModuleLoading() {
  return <SuperadminSecurityMfaListSkeleton />;
}
