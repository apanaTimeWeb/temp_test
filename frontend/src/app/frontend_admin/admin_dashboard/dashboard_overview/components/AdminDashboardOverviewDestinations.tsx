'use client';
// RESPONSIBILITY: Renders accessible destination landmark links for the primary active Admin workspace modules.
import type {
  AdminDashboardDestinationItem,
  AdminDashboardOverviewDestinationsProps,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export type { AdminDashboardDestinationItem };

/**
 * Preserves screen-reader-accessible canonical workspace links for overview navigation.
 */
export function AdminDashboardOverviewDestinations({
  destinations,
  sectionLabel,
  openLabel,
  getTitle,
  getUnavailable,
}: AdminDashboardOverviewDestinationsProps) {
  return (
    <section aria-label={sectionLabel} className="sr-only">
      {destinations.map(({ key, Icon, href }) => (
        <article key={key}>
          <div>
            <Icon size={18} strokeWidth={2} aria-hidden="true" />
            <h2>{getTitle(key)}</h2>
            <p>{getUnavailable(key)}</p>
          </div>
          <Link href={href}>
            <span>{openLabel}</span>
            <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
          </Link>
        </article>
      ))}
    </section>
  );
}

export default AdminDashboardOverviewDestinations;
