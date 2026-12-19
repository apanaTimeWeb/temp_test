'use client';
// RESPONSIBILITY: Layout-matching skeleton for the manager communication complaints page.

import { useTranslations } from 'next-intl';

export function ManagerCommunicationComplaintsLoadingState() {
  const tUi = useTranslations('manager.manager_complaints.ui');
  return (
    <div
      className="space-y-6 p-4 md:p-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={tUi('loading_complaints')}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-md bg-surface" />
          <div className="h-4 w-72 max-w-full rounded-md bg-surface" />
        </div>
        <div className="h-11 w-36 rounded-lg bg-surface" />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
      </div>

      <div className="h-14 w-full rounded-xl border border-border bg-card" />

      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="h-10 w-full rounded-md bg-surface" />
        <div className="h-12 w-full rounded-md bg-surface" />
        <div className="h-12 w-full rounded-md bg-surface" />
        <div className="h-12 w-full rounded-md bg-surface" />
      </div>
    </div>
  );
}
