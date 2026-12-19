'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_analytics/analytics_platform_reports; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminAnalyticsPlatformReportsSkeleton -> route content when ready.
import SuperadminAnalyticsPlatformReportsSkeleton from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsSkeleton';

export default function ModuleLoading() {
  return <SuperadminAnalyticsPlatformReportsSkeleton />;
}
