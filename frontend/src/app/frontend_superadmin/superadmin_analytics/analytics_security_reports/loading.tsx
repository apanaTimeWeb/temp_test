'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_analytics/analytics_security_reports; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminAnalyticsSecurityReportsSkeleton -> route content when ready.
import { SuperadminAnalyticsSecurityReportsSkeleton } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsSkeleton';

export default function ModuleLoading() {
  return <SuperadminAnalyticsSecurityReportsSkeleton />;
}
