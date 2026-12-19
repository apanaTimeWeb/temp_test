'use client';
// RESPONSIBILITY: Local route loading skeleton for superadmin_usage/usage_quota_requests.
import React from 'react';

export function SuperadminUsageQuotaRequestsListSkeleton() {
  return (
    <div className="space-y-6 motion-safe:animate-pulse" aria-busy="true" aria-label="Loading quota requests">
      <div className="h-20 rounded-2xl bg-skeleton-base" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-skeleton-base" />
        ))}
      </div>
      <div className="h-16 rounded-2xl bg-skeleton-base" />
      <div className="h-80 rounded-2xl bg-skeleton-base" />
    </div>
  );
}
