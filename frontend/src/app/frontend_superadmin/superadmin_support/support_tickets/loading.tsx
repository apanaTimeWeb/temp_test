'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_support/support_tickets.
import SuperadminSupportTicketsListSkeleton from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsListSkeleton';

export default function ModuleLoading() {
  return <SuperadminSupportTicketsListSkeleton />;
}
