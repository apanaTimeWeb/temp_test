// components/SuperadminDataBackupOperationsSkeleton.tsx
// RESPONSIBILITY: Renders skeleton placeholder layout mimicking final UI to stabilize CLS (<0.1). No API calls.
'use client';

import React from 'react';

export function SuperadminDataBackupOperationsSkeleton() {
  return (
    <div className="space-y-6 motion-safe:animate-pulse" data-testid="data_backup-skeleton">
      <div className="h-28 rounded-xl border border-border bg-card p-5 space-y-3" />
      <div className="h-10 w-full max-w-sm bg-skeleton-base rounded-lg" />
      <div className="h-64 rounded-xl border border-border bg-card p-4 space-y-4">
        <div className="h-6 w-48 bg-skeleton-base rounded" />
        <div className="h-44 w-full bg-skeleton-base rounded" />
      </div>
    </div>
  );
}
