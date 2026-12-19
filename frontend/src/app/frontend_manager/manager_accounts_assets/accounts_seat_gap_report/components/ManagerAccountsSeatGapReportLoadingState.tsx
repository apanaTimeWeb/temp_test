'use client';
// RESPONSIBILITY: Layout-matching accessible loading skeleton for manager accounts_seat_gap_report.
import { useTranslations } from 'next-intl';

export function ManagerAccountsSeatGapReportLoadingState() {
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');
  return (
    <div
      className="space-y-6 p-4 md:p-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={tUi('loading_seat_gap_report')}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-md bg-skeleton-base" />
          <div className="h-4 w-72 max-w-full rounded-md bg-skeleton-base" />
        </div>
        <div className="h-11 w-32 rounded-lg bg-skeleton-base" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
      </div>
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="h-10 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
      </div>
    </div>
  );
}
