'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_analytics/analytics_billing_reports; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminAnalyticsBillingReportsSkeleton -> route content when ready.
import SuperadminAnalyticsBillingReportsSkeleton from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsSkeleton';

export default function ModuleLoading() {
  return <SuperadminAnalyticsBillingReportsSkeleton />;
}
