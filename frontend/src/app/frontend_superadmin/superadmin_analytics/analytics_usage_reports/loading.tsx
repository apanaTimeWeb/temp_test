'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_analytics/analytics_usage_reports; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminAnalyticsUsageReportsSkeleton -> route content when ready.
import { SuperadminAnalyticsUsageReportsSkeleton } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/components/SuperadminAnalyticsUsageReportsSkeleton';

export default function ModuleLoading() {
  return <SuperadminAnalyticsUsageReportsSkeleton />;
}
