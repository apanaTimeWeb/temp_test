'use client';
// RESPONSIBILITY: Layout-matching loading skeleton for Alumni Directory to prevent CLS.
import { useTranslations } from 'next-intl';

/** Renders a layout-matching skeleton while alumni records load. */
export function ManagerMembersAlumniLoadingState() {
  const tManagerUi = useTranslations('manager.manager_alumni.ui');
  return (
    <div
      className="space-y-5 w-full max-w-full min-w-0"
      role="status"
      aria-busy="true"
      aria-label={tManagerUi('loading_alumni_label')}
      data-testid="manager_members_alumni-loading-state"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="h-8 w-56 rounded-lg bg-surface motion-safe:animate-pulse" />
        <div className="h-11 w-36 rounded-xl bg-surface motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'].map((key) => (
          <div key={key} className="min-h-24 rounded-2xl border border-border bg-card p-4 shadow-card">
            <div className="h-4 w-24 rounded bg-surface motion-safe:animate-pulse" />
            <div className="mt-3 h-7 w-16 rounded bg-surface motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="min-h-80 rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
        <div className="h-11 w-full rounded-xl bg-surface motion-safe:animate-pulse" />
        {['row-1', 'row-2', 'row-3', 'row-4'].map((key) => (
          <div key={key} className="h-12 w-full rounded-lg bg-surface motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
