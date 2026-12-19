// src/app/frontend_superadmin/superadmin_integrations/integrations_overview/not-found.tsx
// RESPONSIBILITY: Next.js App Router route-level 404 handler.
import Link from 'next/link';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-border bg-card">
      <h2 className="text-lg font-bold text-text-primary">Integration Resource Not Found</h2>
      <p className="mt-1 text-xs text-text-secondary">The requested integration view or provider does not exist.</p>
      <Link
        href={SUPERADMIN_INTEGRATIONS_OVERVIEW_ROUTES.root}
        className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors"
      >
        Back to Integrations Hub
      </Link>
    </div>
  );
}
