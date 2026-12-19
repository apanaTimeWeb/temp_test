'use client';
// RESPONSIBILITY: Layout-matching loading skeleton for Monthly Attendance History to prevent CLS.

import { useTranslations } from 'next-intl';

/** Renders a layout-matching skeleton while the monthly attendance register loads. */
export function ManagerAttendanceMonthlyHistoryLoadingState() {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');
  return (
    <div
      className="space-y-5 w-full max-w-full min-w-0"
      role="status"
      aria-busy="true"
      aria-label={tUi('loading_aria')}
      data-testid="manager_attendance_monthly_history-loading-state"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="h-8 w-64 rounded-lg bg-surface motion-safe:animate-pulse" />
        <div className="h-11 w-40 rounded-xl bg-surface motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3.5">
        {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4', 'kpi-5'].map((key) => (
          <div key={key} className="min-h-24 rounded-2xl border border-border bg-card p-4 shadow-card">
            <div className="h-4 w-24 rounded bg-surface motion-safe:animate-pulse" />
            <div className="mt-3 h-7 w-16 rounded bg-surface motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="min-h-96 rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
        <div className="h-10 w-full rounded-xl bg-surface motion-safe:animate-pulse" />
        {['row-1', 'row-2', 'row-3', 'row-4', 'row-5'].map((key) => (
          <div key={key} className="h-12 w-full rounded-lg bg-surface motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
