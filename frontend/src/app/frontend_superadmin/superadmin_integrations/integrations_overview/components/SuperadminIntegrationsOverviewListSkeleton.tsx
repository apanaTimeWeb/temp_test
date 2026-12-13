// components/SuperadminIntegrationsOverviewListSkeleton.tsx
// RESPONSIBILITY: Display premium pulse skeleton matching actual layout while data is loading.
// DATA FLOW: Stateless UI skeleton.
'use client';

import React from 'react';

export const SuperadminIntegrationsOverviewListSkeleton: React.FC = () => {
  return (
    <div
      className="space-y-6 motion-safe:animate-pulse"
      data-testid="superadmin-integrations-skeleton"
      aria-label="Loading integrations hub..."
    >
      {/* Top Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl border border-border bg-card">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-skeleton-base" />
          <div className="space-y-2">
            <div className="h-5 w-56 rounded-md bg-skeleton-base" />
            <div className="h-3.5 w-80 max-w-full rounded-md bg-skeleton-base" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 rounded-xl bg-skeleton-base" />
          <div className="h-9 w-24 rounded-xl bg-skeleton-base" />
        </div>
      </div>

      {/* KPI Cards Row Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
            <div className="h-3 w-20 rounded bg-skeleton-base" />
            <div className="h-6 w-14 rounded-md bg-skeleton-base" />
          </div>
        ))}
      </div>

      {/* Filter bar Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-8 w-24 rounded-xl bg-skeleton-base" />
          ))}
        </div>
        <div className="h-9 w-full sm:w-72 rounded-xl bg-skeleton-base" />
      </div>

      {/* Grid Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-skeleton-base" />
                <div className="space-y-2">
                  <div className="h-4 w-36 rounded bg-skeleton-base" />
                  <div className="h-3 w-24 rounded bg-skeleton-base" />
                </div>
              </div>
              <div className="h-5 w-16 rounded-full bg-skeleton-base" />
            </div>
            <div className="h-14 w-full rounded-xl bg-skeleton-base" />
            <div className="flex justify-between items-center pt-3 border-t border-border">
              <div className="h-4 w-20 rounded bg-skeleton-base" />
              <div className="h-8 w-24 rounded-xl bg-skeleton-base" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
