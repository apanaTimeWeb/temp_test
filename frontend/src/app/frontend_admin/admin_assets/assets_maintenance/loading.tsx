// RESPONSIBILITY: Route-level loading skeleton for admin assets maintenance viewer.
// FLOW: Next.js Suspense -> loading.tsx

'use client';

import {
  ADMIN_ASSETS_MAINTENANCE_SKELETON_KPIS,
  ADMIN_ASSETS_MAINTENANCE_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/constants/admin_assets_maintenance.constants';

export default function FeatureLoading() {
  return (
    <div role="status" aria-busy="true" className="space-y-6">
      <div className="space-y-2">
        <div className="h-6 w-48 rounded-full bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-8 w-64 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_ASSETS_MAINTENANCE_SKELETON_KPIS.map((id) => (
          <div key={id} className="h-28 rounded-2xl border border-border bg-card p-5">
            <div className="h-4 w-28 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="mt-4 h-7 w-24 rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
        {ADMIN_ASSETS_MAINTENANCE_SKELETON_ROWS.map((id) => (
          <div key={id} className="h-11 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
