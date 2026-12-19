'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_integrations/integrations_overview.
import { SuperadminIntegrationsOverviewListSkeleton } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewListSkeleton';

export default function ModuleLoading() {
  return <SuperadminIntegrationsOverviewListSkeleton />;
}
