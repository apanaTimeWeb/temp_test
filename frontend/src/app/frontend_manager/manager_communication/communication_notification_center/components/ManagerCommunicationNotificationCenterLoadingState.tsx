'use client';
// RESPONSIBILITY: Layout-matching CLS-safe loading skeleton for notification center.

import { useTranslations } from 'next-intl';

export function ManagerCommunicationNotificationCenterLoadingState() {
  const tUi = useTranslations('manager.manager_notification_center.ui');
  return (
    <div
      className="space-y-6 p-4 md:p-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={tUi('loading_this_section')}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-md bg-skeleton-base" />
          <div className="h-4 w-72 max-w-full rounded-md bg-skeleton-base" />
        </div>
        <div className="h-11 w-36 rounded-lg bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-64 rounded-xl border border-border bg-card lg:col-span-2" />
        <div className="h-64 rounded-xl border border-border bg-card" />
      </div>

      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="h-10 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
      </div>
    </div>
  );
}
