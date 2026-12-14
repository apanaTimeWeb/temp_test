'use client';
// RESPONSIBILITY: Layout-matching loading skeleton for Group Admission to prevent CLS.

/** Renders a layout-matching skeleton while group admission batches and options load. */
export function ManagerMembersGroupAdmissionLoadingState() {
  return (
    <div className="space-y-6 w-full max-w-full min-w-0" role="status" aria-busy="true" data-testid="manager_members_group_admission-loading-state">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="h-8 w-64 rounded-lg bg-surface motion-safe:animate-pulse" />
        <div className="h-10 w-40 rounded-xl bg-surface motion-safe:animate-pulse" />
      </div>
      <div className="min-h-64 rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
        <div className="h-6 w-48 rounded bg-surface motion-safe:animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {['g-1', 'g-2', 'g-3', 'g-4'].map((key) => (
            <div key={key} className="h-24 rounded-xl bg-surface motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
      <div className="min-h-64 rounded-2xl border border-border bg-card p-5 shadow-card space-y-3">
        <div className="h-6 w-44 rounded bg-surface motion-safe:animate-pulse" />
        {['r-1', 'r-2', 'r-3'].map((key) => (
          <div key={key} className="h-12 w-full rounded-lg bg-surface motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
